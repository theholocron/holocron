import { stripVTControlCharacters } from "node:util";

import { fakeLogger } from "@theholocron/observability/testing";
import { describe, expect, it, vi } from "vitest";

import { type LoadedConfig, resolveConfig } from "../../config/index.js";
import { MissingTokenError, type PluginImporter, PluginLoader } from "../../plugin/index.js";
import { runDoctorEnvironments } from "./doctor-environments.js";

type Raw = Parameters<typeof resolveConfig>[0];

const loadedWith = (repo: Record<string, unknown> | undefined, providers: Record<string, unknown>): LoadedConfig => ({
	resolved: resolveConfig({ name: "demo", providers, repo } as Raw),
	filepath: "/tmp/test/holocron.config.json",
});

const WITH_PROVIDER = { environments: "github" };

function loaderWith(loaded: LoadedConfig, environments: Record<string, unknown> | null): PluginLoader {
	const importer = vi.fn(async (pkg: string) => {
		if (pkg !== "@theholocron/holocron-plugin-github" || !environments) throw new Error(`MODULE_NOT_FOUND: ${pkg}`);
		return {
			createPlugin: () => ({
				name: "gh",
				capabilities: { environments: () => ({ providerName: "github", ...environments }) },
			}),
		} as unknown as Awaited<ReturnType<PluginImporter>>;
	});
	return new PluginLoader(loaded.resolved, { repoRoot: "/tmp/test" }, importer as unknown as PluginImporter);
}

async function run(loaded: LoadedConfig, environments: Record<string, unknown> | null) {
	const lines: string[] = [];
	const report = await runDoctorEnvironments({
		loaded,
		context: { repoRoot: "/tmp/test" },
		loader: loaderWith(loaded, environments),
		print: (l) => lines.push(stripVTControlCharacters(l)),
		logger: fakeLogger(),
	});
	return { report, lines };
}

const listing = (...names: string[]) => ({ listEnvironments: async () => names.map((name) => ({ name })) });

describe("doctor environments", () => {
	it("expects nothing when nothing is declared, and lists what the provider holds as information", async () => {
		const listEnvironments = vi.fn(async () => [{ name: "staging" }]);
		const { report, lines } = await run(loadedWith(undefined, WITH_PROVIDER), { listEnvironments });
		expect(report.status).toBe("ok");
		expect(report.rows[0]).toMatchObject({ id: "environments", status: "ok", detail: "none declared" });
		expect(report.rows[1]).toMatchObject({ id: "environments-undeclared", detail: "1 not declared: staging" });
		expect(lines[0]).toContain("environments exist");
		expect(lines.at(-1)).toBe("1 ok, 0 fail, 1 skipped");
	});

	it("passes with nothing declared when the provider cannot be read, and with no provider at all", async () => {
		const unreadable = await run(loadedWith(undefined, WITH_PROVIDER), {
			listEnvironments: async () => {
				throw new MissingTokenError("github");
			},
		});
		expect(unreadable.report.status).toBe("ok");
		expect(unreadable.report.rows).toHaveLength(1);
		const none = await run(loadedWith(undefined, {}), null);
		expect(none.report.rows).toHaveLength(1);
		expect(none.report.rows[0]).toMatchObject({ status: "ok", detail: "none declared" });
	});

	it("expects the environments repo.secrets names, once each whatever their case, and never fails for an extra one", async () => {
		const { report } = await run(
			loadedWith(
				{ secrets: { environments: { Production: ["A"], qa: ["B"], production: ["C"] } } },
				WITH_PROVIDER
			),
			listing("production", "qa", "preview")
		);
		expect(report.status).toBe("ok");
		expect(report.rows[0]).toMatchObject({ status: "ok", detail: "2 of 2 exist" });
	});

	describe("an Environment nothing declares", () => {
		const secrets = { secrets: { environments: { production: ["A"] } } };

		it("is an information row naming it, and does not fail the run", async () => {
			const { report, lines } = await run(
				loadedWith(secrets, WITH_PROVIDER),
				listing("Production", "staging", "github-pages")
			);
			expect(report.status).toBe("ok");
			expect(report.rows).toHaveLength(2);
			expect(report.rows[1]).toMatchObject({
				id: "environments-undeclared",
				status: "skip",
				detail: "2 not declared: staging, github-pages",
			});
			expect(lines.at(-1)).toBe("1 ok, 0 fail, 1 skipped");
		});

		it("leaves out a name doctor.manualEnvironments lists, whatever its case, and adds no row when none is left", async () => {
			const loaded = {
				resolved: resolveConfig({
					name: "demo",
					providers: WITH_PROVIDER,
					repo: secrets.secrets ? secrets : undefined,
					doctor: { manualEnvironments: ["GitHub-Pages", "wiki (Preview)"] },
				} as Raw),
				filepath: "/tmp/test/holocron.config.json",
			} as LoadedConfig;
			const { report } = await run(loaded, listing("production", "github-pages", "Wiki (Preview)"));
			expect(report.rows).toHaveLength(1);
			expect(report.summary).toEqual({ ok: 1, fail: 0, skip: 0 });
		});

		it("is still listed when the declared ones are missing, beside the failing row", async () => {
			const { report } = await run(loadedWith(secrets, WITH_PROVIDER), listing("staging"));
			expect(report.status).toBe("fail");
			expect(report.rows.map((r) => r.id)).toEqual(["environments", "environments-undeclared"]);
		});
	});

	describe("a declared Environment (#2674)", () => {
		const gate = {
			environments: [
				{ name: "sentinel-production", reviewers: [{ type: "User", id: 1 }], preventSelfReview: false },
			],
		};
		const have = (extra: Record<string, unknown> = {}) => ({
			listEnvironments: async () => [
				{ name: "production" },
				{
					name: "Sentinel-Production",
					reviewers: [{ type: "User", id: 1 }],
					preventSelfReview: false,
					...extra,
				},
			],
		});

		it("passes when it exists with the declared reviewers", async () => {
			const { report } = await run(loadedWith(gate, WITH_PROVIDER), have());
			expect(report.rows[0]).toMatchObject({ status: "ok", detail: "1 of 1 exist" });
		});

		it("fails when it is missing, so the production gate cannot be skipped unnoticed", async () => {
			const { report } = await run(loadedWith(gate, WITH_PROVIDER), listing("production"));
			expect(report.status).toBe("fail");
			expect(JSON.stringify(report.rows[0]?.problems)).toContain("sentinel-production");
		});

		it("fails when its reviewers differ from the declaration", async () => {
			const { report } = await run(loadedWith(gate, WITH_PROVIDER), have({ reviewers: [] }));
			expect(report.status).toBe("fail");
			expect(report.rows[0]?.problems).toContain("sentinel-production: required reviewers lack User:1");
		});
	});

	it("fails on a missing environment and says which", async () => {
		const { report } = await run(
			loadedWith({ secrets: { environments: { qa: ["B"] } } }, WITH_PROVIDER),
			listing("production")
		);
		expect(report.status).toBe("fail");
		expect(report.rows[0]).toMatchObject({ status: "fail", detail: "1 problem(s)" });
		expect(report.rows[0]!.problems).toEqual(["missing environment qa"]);
	});

	it("fails with the message when the read throws", async () => {
		const { report } = await run(loadedWith({ environments: [{ name: "gate" }] }, WITH_PROVIDER), {
			listEnvironments: async () => {
				throw new Error("403 Forbidden");
			},
		});
		expect(report.rows[0]).toMatchObject({ status: "fail", detail: "403 Forbidden" });
	});

	it("skips, with the message, when the provider has no token for it", async () => {
		const { report } = await run(loadedWith({ environments: [{ name: "gate" }] }, WITH_PROVIDER), {
			listEnvironments: async () => {
				throw new MissingTokenError("needs the admin token");
			},
		});
		expect(report.status).toBe("skip");
		expect(report.reason).toBe("needs the admin token");
	});

	it("says none declared when there is no provider and no environment is named", async () => {
		const { report } = await run(loadedWith(undefined, {}), null);
		expect(report.rows[0]).toMatchObject({ status: "ok", detail: "none declared" });
		expect(report.reason).toBeUndefined();
	});

	it("skips, with the reason, when environments are named but there is no provider", async () => {
		const { report, lines } = await run(loadedWith({ secrets: { environments: { qa: ["B"] } } }, {}), null);
		expect(report.status).toBe("skip");
		expect(report.rows[0]!.detail).toBe("no `environments` provider to check them with");
		expect(lines.at(-1)).toBe("0 ok, 0 fail, 1 skipped");
	});

	it("prints to the console and builds its own loader when none is passed", async () => {
		const log = vi.spyOn(console, "log").mockImplementation(() => {});
		const report = await runDoctorEnvironments({
			loaded: loadedWith(undefined, {}),
			context: { repoRoot: "/tmp/test" },
		});
		log.mockRestore();
		expect(report.status).toBe("ok");
	});
});
