import { stripVTControlCharacters } from "node:util";

import { afterEach, describe, expect, it, vi } from "vitest";

import { resolveConfig } from "../../config/index.js";
import type { PluginLoader, PluginProbes, ProbeContext } from "../../plugin/index.js";
import type { PluginToken } from "../auth/index.js";
import { runDoctorTokens } from "./doctor-tokens.js";

const CI_SECRET = "ci-token-VALUE-123";
const DEV_SECRET = "dev-token-VALUE-456";
const gitExec = async () => "git@github.com:acme/demo.git\n";

type Body = (ctx: ProbeContext) => Promise<void> | void;

const TOKEN = (over: Partial<PluginToken> = {}): PluginToken => ({
	envName: "HOLOCRON_DEMO_TOKEN",
	keyringKey: "demo",
	expect: { permissions: { ci: { pages: "required", dns: "absent" }, dev: { pages: "required" } } },
	...over,
});

interface Fakes {
	/** Environment name to its variables; one that is missing throws, as `op` does. */
	environments?: Record<string, Record<string, string>>;
	tokens?: PluginToken[] | Error;
	probes?: PluginProbes | null;
	body?: Body;
	vault?: "none" | "cannot-read";
	providers?: Record<string, unknown>;
	/** Providers a workspace app's config names, loaded by name next to the configured ones. */
	workspaceProviders?: Array<{ provider: string; packageName: string; options: Record<string, unknown> }>;
	/** `--check-write`. */
	checkWrite?: boolean;
	/** The config's `doctor` block. */
	doctor?: Record<string, unknown>;
}

async function run(fakes: Fakes = {}) {
	const lines: string[] = [];
	const environments = fakes.environments ?? {
		"acme/demo - ci": { HOLOCRON_DEMO_TOKEN: CI_SECRET },
		"acme/demo - dev": { HOLOCRON_DEMO_TOKEN: DEV_SECRET },
	};
	const readEnvironment = vi.fn(async (name: string) => {
		const found = environments[name];
		if (!found) throw new Error(`no Environment ${name}`);
		return found;
	});
	const seenTokens: Array<string | undefined> = [];
	const seenArgs: Array<readonly string[]> = [];
	const probes: PluginProbes =
		fakes.probes === null
			? {}
			: (fakes.probes ?? {
					token: {
						summary: "Check the token.",
						writes: false,
						acceptsToken: true,
						run: async (ctx: ProbeContext) => {
							seenArgs.push(ctx.args ?? []);
							await (fakes.body ?? ((c) => c.say({ status: "ok", label: "pages" })))(ctx);
						},
					},
				});
	const loaderFor = (context?: { cliTokens?: Record<string, string> }) => {
		seenTokens.push(context?.cliTokens?.demo);
		return {
			load: async () => undefined,
			loadedKeys: () => ["vault"],
			loadFailures: () => [],
			has: (key: string) => key === "vault" && fakes.vault !== "none",
			get: () =>
				fakes.vault === "cannot-read"
					? { providerName: "doppler" }
					: { providerName: "1password", readEnvironment },
			probes: () => new Map([["demo", probes]]),
		} as unknown as PluginLoader;
	};
	const report = await runDoctorTokens({
		loaded: {
			resolved: resolveConfig({
				name: "demo",
				org: "acme",
				providers: fakes.providers ?? { vault: "1password", logs: "demo" },
				...(fakes.doctor ? { doctor: fakes.doctor } : {}),
			} as never),
			filepath: "/tmp/x",
		},
		context: { repoRoot: "/tmp" },
		...(fakes.checkWrite ? { checkWrite: true } : {}),
		loader: loaderFor(),
		makeLoader: (context) => loaderFor(context),
		...(fakes.workspaceProviders ? { workspaceProviders: fakes.workspaceProviders } : {}),
		providerTokens: async (provider) => {
			if (fakes.tokens instanceof Error) throw fakes.tokens;
			return provider === "demo" ? (fakes.tokens ?? [TOKEN()]) : [];
		},
		gitExec,
		print: (line) => lines.push(stripVTControlCharacters(line)),
		logger: { info: vi.fn() } as never,
	});
	return { report, text: lines.join("\n"), readEnvironment, seenTokens, seenArgs };
}

const rowOf = (report: Awaited<ReturnType<typeof run>>["report"], id: string) => report.rows.find((r) => r.id === id)!;
afterEach(() => vi.restoreAllMocks());

describe("doctor tokens", () => {
	it("runs the token probe for each token and layer it is declared for, with its name and layer, and passes", async () => {
		const { report, seenArgs, seenTokens } = await run();
		expect(report.status).toBe("ok");
		expect(report.rows.map((r) => r.id)).toEqual([
			"tokens:1password",
			"tokens:dev:demo:HOLOCRON_DEMO_TOKEN",
			"tokens:ci:demo:HOLOCRON_DEMO_TOKEN",
		]);
		expect(rowOf(report, "tokens:dev:demo:HOLOCRON_DEMO_TOKEN")).toMatchObject({
			status: "ok",
			title: "dev: HOLOCRON_DEMO_TOKEN (demo)",
			detail: "1 check passed",
		});
		expect(rowOf(report, "tokens:ci:demo:HOLOCRON_DEMO_TOKEN").status).toBe("ok");
		expect(seenArgs).toEqual([
			["--layer", "dev", "--token-name", "HOLOCRON_DEMO_TOKEN"],
			["--layer", "ci", "--token-name", "HOLOCRON_DEMO_TOKEN"],
		]);
		expect(seenTokens.filter(Boolean)).toEqual([DEV_SECRET, CI_SECRET]);
	});

	it("skips a token doctor.unusedTokens names, with its reason, and reads no Environment for it", async () => {
		const { report, seenArgs, readEnvironment } = await run({
			doctor: { unusedTokens: { HOLOCRON_DEMO_TOKEN: { reason: "this repo has no demo" } } },
		});
		expect(report.status).toBe("skip");
		expect(rowOf(report, "tokens:dev:demo:HOLOCRON_DEMO_TOKEN")).toMatchObject({
			status: "skip",
			detail: "this repo has no demo",
		});
		expect(rowOf(report, "tokens:ci:demo:HOLOCRON_DEMO_TOKEN").status).toBe("skip");
		expect(seenArgs).toEqual([]);
		expect(readEnvironment).not.toHaveBeenCalled();
	});

	it("skips an unused token that is not even held, with the default reason, instead of failing", async () => {
		const { report } = await run({ environments: {}, doctor: { unusedTokens: { HOLOCRON_DEMO_TOKEN: true } } });
		expect(report.summary.fail).toBe(0);
		expect(rowOf(report, "tokens:dev:demo:HOLOCRON_DEMO_TOKEN").detail).toBe("not used by this repo");
	});

	it("hands the probe the permission checks marked unused, and judges the token otherwise as before", async () => {
		const { report, seenArgs } = await run({
			doctor: { unusedTokens: { HOLOCRON_DEMO_TOKEN: { permissions: ["pages", "dns"] } } },
		});
		expect(report.status).toBe("ok");
		expect(seenArgs[0]).toEqual([
			"--layer",
			"dev",
			"--token-name",
			"HOLOCRON_DEMO_TOKEN",
			"--unused-permissions",
			"pages,dns",
		]);
	});

	it("judges a token the config does not name exactly as without the key", async () => {
		const { seenArgs } = await run({ doctor: { unusedTokens: { OTHER_TOKEN: true } } });
		expect(seenArgs[0]).toEqual(["--layer", "dev", "--token-name", "HOLOCRON_DEMO_TOKEN"]);
	});

	it("hands each probe --check-write only when asked, so a plain run stays read-only", async () => {
		const { seenArgs } = await run({ checkWrite: true });
		expect(seenArgs).toEqual([
			["--layer", "dev", "--token-name", "HOLOCRON_DEMO_TOKEN", "--check-write"],
			["--layer", "ci", "--token-name", "HOLOCRON_DEMO_TOKEN", "--check-write"],
		]);
	});

	it("fails on a permission it must not have, and on one it lacks, and never prints a token", async () => {
		const { report, text } = await run({
			environments: {
				"acme/demo - ci": { HOLOCRON_DEMO_TOKEN: CI_SECRET },
				"acme/demo - dev": { HOLOCRON_DEMO_TOKEN: CI_SECRET },
			},
			body: ({ say, args }) => {
				say({ status: "fail", label: "dns", detail: `has it, token ${CI_SECRET} (${(args ?? []).join(" ")})` });
				say({ status: "fail", label: "pages", detail: "no access" });
			},
		});
		expect(report.status).toBe("fail");
		const failed = rowOf(report, "tokens:ci:demo:HOLOCRON_DEMO_TOKEN");
		expect(failed).toMatchObject({ status: "fail", detail: "2 of 2 checks failed" });
		expect(failed.problems[1]).toBe("pages: no access");
		expect(text).not.toContain(CI_SECRET);
		expect(JSON.stringify(report.rows)).not.toContain(CI_SECRET);
	});

	it("fails a layer that should hold the token and does not, and one that holds none of the plugin's tokens", async () => {
		const missing = await run({
			tokens: [TOKEN(), TOKEN({ envName: "HOLOCRON_DEMO_OTHER" })],
			environments: {
				"acme/demo - ci": { HOLOCRON_DEMO_TOKEN: CI_SECRET },
				"acme/demo - dev": { HOLOCRON_DEMO_TOKEN: DEV_SECRET },
			},
		});
		expect(rowOf(missing.report, "tokens:ci:demo:HOLOCRON_DEMO_OTHER")).toMatchObject({
			status: "fail",
			detail: "not held in acme/demo - ci",
		});
		expect(rowOf(missing.report, "tokens:ci:demo:HOLOCRON_DEMO_TOKEN").status).toBe("ok");

		const none = await run({
			environments: { "acme/demo - ci": { OTHER: "x" }, "acme/demo - dev": { HOLOCRON_DEMO_TOKEN: DEV_SECRET } },
		});
		expect(rowOf(none.report, "tokens:ci:demo:HOLOCRON_DEMO_TOKEN")).toMatchObject({
			status: "fail",
			detail: "not held in this layer",
		});
		expect(none.report.status).toBe("fail");
	});

	it("skips, with the reason, a layer whose Environment cannot be read", async () => {
		const { report } = await run({ environments: { "acme/demo - dev": { HOLOCRON_DEMO_TOKEN: DEV_SECRET } } });
		expect(rowOf(report, "tokens:ci:demo:HOLOCRON_DEMO_TOKEN")).toMatchObject({ status: "skip" });
		expect(rowOf(report, "tokens:ci:demo:HOLOCRON_DEMO_TOKEN").detail).toContain("could not read the Environment");
		expect(report.status).toBe("ok");
	});

	it("skips every layer when there is no vault that reads an Environment", async () => {
		for (const vault of ["none", "cannot-read"] as const) {
			const { report } = await run({ vault });
			expect(report.status).toBe("skip");
			expect(report.rows.every((r) => r.status === "skip")).toBe(true);
			expect(report.reason).toContain("needs a vault provider");
		}
	});

	it("reports a probe that throws as a failing row", async () => {
		const { report } = await run({
			environments: {
				"acme/demo - ci": { HOLOCRON_DEMO_TOKEN: CI_SECRET },
				"acme/demo - dev": { HOLOCRON_DEMO_TOKEN: CI_SECRET },
			},
			body: () => {
				throw new Error(`boom ${CI_SECRET}`);
			},
		});
		const failed = rowOf(report, "tokens:ci:demo:HOLOCRON_DEMO_TOKEN");
		expect(failed.status).toBe("fail");
		expect(JSON.stringify(report.rows)).not.toContain(CI_SECRET);
	});

	it("reports a probe that cannot be built from the reloaded loader as a failing row, never the token", async () => {
		const lines: string[] = [];
		const base = {
			load: async () => undefined,
			loadedKeys: () => ["vault"],
			loadFailures: () => [],
			has: () => true,
			get: () => ({
				providerName: "1password",
				readEnvironment: async () => ({ HOLOCRON_DEMO_TOKEN: CI_SECRET }),
			}),
			probes: () =>
				new Map([
					["demo", { token: { summary: "s", writes: false, acceptsToken: true, run: async () => {} } }],
				]),
		};
		const report = await runDoctorTokens({
			loaded: {
				resolved: resolveConfig({
					name: "demo",
					org: "acme",
					providers: { vault: "1password", logs: "demo" },
				} as never),
				filepath: "/tmp/x",
			},
			context: { repoRoot: "/tmp" },
			loader: base as never,
			makeLoader: () =>
				({
					...base,
					load: async () => {
						throw new Error(`cannot load ${CI_SECRET}`);
					},
				}) as never,
			providerTokens: async (p) => (p === "demo" ? [TOKEN()] : []),
			gitExec,
			print: (l) => lines.push(l),
			logger: { info: vi.fn() } as never,
		});
		expect(report.status).toBe("fail");
		expect(JSON.stringify(report.rows)).not.toContain(CI_SECRET);
		expect(JSON.stringify(report.rows)).toContain("[redacted]");
	});

	it("falls back to the first loader's probe when the reloaded one lacks it", async () => {
		const first = {
			token: {
				summary: "s",
				writes: false,
				acceptsToken: true,
				run: async (c: ProbeContext) => c.say({ status: "ok", label: "x" }),
			},
		};
		const base = {
			load: async () => undefined,
			loadedKeys: () => ["vault"],
			loadFailures: () => [],
			has: () => true,
			get: () => ({
				providerName: "1password",
				readEnvironment: async () => ({ HOLOCRON_DEMO_TOKEN: CI_SECRET }),
			}),
		};
		const report = await runDoctorTokens({
			loaded: {
				resolved: resolveConfig({
					name: "demo",
					org: "acme",
					providers: { vault: "1password", logs: "demo" },
				} as never),
				filepath: "/tmp/x",
			},
			context: { repoRoot: "/tmp" },
			loader: { ...base, probes: () => new Map([["demo", first]]) } as never,
			makeLoader: () => ({ ...base, probes: () => new Map() }) as never,
			providerTokens: async (p) => (p === "demo" ? [TOKEN()] : []),
			gitExec,
			print: () => {},
			logger: { info: vi.fn() } as never,
		});
		expect(report.status).toBe("ok");
	});

	it("skips, never fails, a provider with no declared layers, no token probe, or tokens that cannot be read", async () => {
		const noLayers = await run({ tokens: [{ envName: "X", keyringKey: "x" }] });
		expect(rowOf(noLayers.report, "tokens:demo")).toMatchObject({ status: "skip" });
		expect(rowOf(noLayers.report, "tokens:demo").detail).toContain("declares no token layers");
		expect(noLayers.report.status).toBe("skip");

		const noProbe = await run({ probes: null });
		expect(rowOf(noProbe.report, "tokens:demo").detail).toContain("no `token` probe");

		const plainProbe = await run({ probes: { token: { summary: "s", writes: false, run: async () => {} } } });
		expect(rowOf(plainProbe.report, "tokens:demo").status).toBe("skip");

		const unreadable = await run({ tokens: new Error("plugin missing") });
		expect(rowOf(unreadable.report, "tokens:demo").detail).toContain("could not read its tokens: plugin missing");
		expect(unreadable.report.status).toBe("skip");
	});

	it("is a skip with a reason when the config names no provider", async () => {
		const { report } = await run({ providers: {} });
		expect(report).toMatchObject({ status: "skip", rows: [], reason: "no plugin declares a token layer" });
	});

	it("counts a provider named by a many-capability entry once", async () => {
		const { report } = await run({ providers: { vault: "1password", tooling: ["demo", "demo"] } });
		expect(report.rows.filter((r) => r.id.startsWith("tokens:ci:demo")).length).toBe(1);
	});

	it("checks a provider only a workspace app names, as one of the configured ones", async () => {
		const { report } = await run({
			providers: { vault: "1password" },
			workspaceProviders: [{ provider: "demo", packageName: "@theholocron/holocron-plugin-demo", options: {} }],
		});
		expect(report.status).toBe("ok");
		expect(report.rows.map((r) => r.id)).toEqual([
			"tokens:1password",
			"tokens:dev:demo:HOLOCRON_DEMO_TOKEN",
			"tokens:ci:demo:HOLOCRON_DEMO_TOKEN",
		]);
	});

	it("counts a provider the config and a workspace app both name once", async () => {
		const { report } = await run({
			workspaceProviders: [{ provider: "demo", packageName: "@theholocron/holocron-plugin-demo", options: {} }],
		});
		expect(report.rows.filter((r) => r.id.startsWith("tokens:ci:demo")).length).toBe(1);
	});

	it("builds the default loader from the config and prints through the console by default", async () => {
		const log = vi.spyOn(console, "log").mockImplementation(() => {});
		const { PluginLoader } = await import("../../plugin/index.js");
		const spy = vi.spyOn(PluginLoader.prototype, "load").mockResolvedValue(undefined as never);
		vi.spyOn(PluginLoader.prototype, "loadFailures").mockReturnValue([
			{ key: "x", provider: "x", error: new Error("e") },
		] as never);
		vi.spyOn(PluginLoader.prototype, "loadedKeys").mockReturnValue(["vault"] as never);
		vi.spyOn(PluginLoader.prototype, "probes").mockReturnValue(new Map());
		const report = await runDoctorTokens({
			loaded: {
				resolved: resolveConfig({ name: "demo", org: "acme", providers: {} } as never),
				filepath: "/tmp/x",
			},
			context: { repoRoot: "/tmp" },
			workspaceProviders: [],
			providerTokens: async () => [],
		});
		expect(spy).toHaveBeenCalled();
		expect(report.status).toBe("skip");
		expect(log).toHaveBeenCalled();
	});
});

describe("doctor tokens: forbidden layers", () => {
	const FORBID = (over: Partial<NonNullable<PluginToken["expect"]>> = {}): PluginToken =>
		TOKEN({ expect: { layers: ["ci"], forbiddenLayers: ["prod", "preview"], ...over } });
	const ID = (layer: string) => `tokens:${layer}:demo:HOLOCRON_DEMO_TOKEN`;
	const CI_ONLY = { "acme/demo - ci": { HOLOCRON_DEMO_TOKEN: CI_SECRET } };

	it("passes a forbidden layer that does not hold the token, in layer order after the declared ones", async () => {
		const { report } = await run({
			tokens: [FORBID()],
			environments: {
				...CI_ONLY,
				"acme/demo - prod": { OTHER: "x" },
				"acme/demo - preview": {},
			},
		});
		expect(report.status).toBe("ok");
		expect(report.rows.map((r) => r.id)).toEqual(["tokens:1password", ID("ci"), ID("prod"), ID("preview")]);
		expect(rowOf(report, ID("prod"))).toMatchObject({
			status: "ok",
			title: "prod: HOLOCRON_DEMO_TOKEN (demo)",
			detail: "not held, as declared",
		});
		expect(rowOf(report, ID("preview")).status).toBe("ok");
	});

	it("fails a forbidden layer that holds the token, names where it belongs, never prints it, and fails the run", async () => {
		const PROD_SECRET = "prod-token-VALUE-789";
		const { report, text, seenArgs, seenTokens } = await run({
			tokens: [FORBID()],
			environments: {
				...CI_ONLY,
				"acme/demo - prod": { HOLOCRON_DEMO_TOKEN: PROD_SECRET },
				"acme/demo - preview": {},
			},
		});
		const failed = rowOf(report, ID("prod"));
		expect(failed).toMatchObject({
			status: "fail",
			detail: "held in acme/demo - prod, a layer it is not declared for",
		});
		expect(failed.problems).toEqual([
			"HOLOCRON_DEMO_TOKEN is held in acme/demo - prod but is declared only for ci",
		]);
		expect(report.status).toBe("fail");
		expect(report.summary.fail).toBe(1);
		expect(text).not.toContain(PROD_SECRET);
		expect(JSON.stringify(report.rows)).not.toContain(PROD_SECRET);
		// The probe ran for the declared layer only, and never with the forbidden layer's token.
		expect(seenArgs).toEqual([["--layer", "ci", "--token-name", "HOLOCRON_DEMO_TOKEN"]]);
		expect(seenTokens).not.toContain(PROD_SECRET);
	});

	it("finds the token under its vendor name too", async () => {
		const { report } = await run({
			tokens: [{ ...FORBID({ forbiddenLayers: ["prod"] }), vendorEnvName: "DEMO_TOKEN" }],
			environments: { ...CI_ONLY, "acme/demo - prod": { DEMO_TOKEN: "x" } },
		});
		expect(rowOf(report, ID("prod")).status).toBe("fail");
	});

	it("skips, with the reason and never as a pass, a forbidden layer whose Environment cannot be read", async () => {
		const { report } = await run({ tokens: [FORBID()], environments: CI_ONLY });
		for (const layer of ["prod", "preview"]) {
			expect(rowOf(report, ID(layer))).toMatchObject({ status: "skip" });
			expect(rowOf(report, ID(layer)).detail).toContain("could not read the Environment");
		}
		expect(report.status).toBe("ok");
	});

	it("skips every row when there is no vault that reads an Environment", async () => {
		const { report } = await run({ tokens: [FORBID()], vault: "none" });
		expect(report.status).toBe("skip");
		expect(report.rows.filter((r) => r.id.startsWith("tokens:prod")).map((r) => r.status)).toEqual(["skip"]);
	});

	it("reads `local` the way the CLI does, so a token in `dev` is seen there", async () => {
		const { report } = await run({
			tokens: [FORBID({ layers: ["ci"], forbiddenLayers: ["local"] })],
			environments: { ...CI_ONLY, "acme/demo - dev": { HOLOCRON_DEMO_TOKEN: DEV_SECRET } },
		});
		expect(rowOf(report, ID("local")).status).toBe("fail");
		expect(report.rows.map((r) => r.id).slice(0, 3)).toEqual(["tokens:1password", ID("local"), ID("ci")]);
	});

	it("checks a token that only forbids layers with no probe, and says it is declared for no layer", async () => {
		const { report } = await run({
			tokens: [TOKEN({ expect: { forbiddenLayers: ["prod"] } })],
			probes: null,
			environments: { "acme/demo - prod": { HOLOCRON_DEMO_TOKEN: "x" } },
		});
		expect(rowOf(report, ID("prod"))).toMatchObject({ status: "fail" });
		expect(rowOf(report, ID("prod")).problems[0]).toContain("declared only for no layer");
	});

	it("still skips a provider that declares layers but has no token probe", async () => {
		const { report } = await run({ tokens: [FORBID()], probes: null });
		expect(rowOf(report, "tokens:demo").detail).toContain("no `token` probe");
		expect(report.rows.some((r) => r.id.startsWith("tokens:prod"))).toBe(false);
	});

	it("skips a provider whose declaration is both declared and forbidden, with the reason", async () => {
		const { report } = await run({ tokens: [FORBID({ forbiddenLayers: ["ci"] })] });
		expect(rowOf(report, "tokens:demo")).toMatchObject({ status: "skip" });
		expect(rowOf(report, "tokens:demo").detail).toContain(
			"could not read its tokens: HOLOCRON_DEMO_TOKEN is both declared for and forbidden in the ci layer"
		);
	});

	it("leaves a plugin with no forbiddenLayers exactly as it was", async () => {
		const { report } = await run();
		expect(report.rows.map((r) => r.id)).toEqual([
			"tokens:1password",
			"tokens:dev:demo:HOLOCRON_DEMO_TOKEN",
			"tokens:ci:demo:HOLOCRON_DEMO_TOKEN",
		]);
	});
});
