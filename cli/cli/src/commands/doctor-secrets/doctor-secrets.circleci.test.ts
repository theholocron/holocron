import { stripVTControlCharacters } from "node:util";

import { fakeLogger } from "@theholocron/observability/testing";
import { describe, expect, it, vi } from "vitest";

import { resolveConfig } from "../../config/index.js";
import { type PluginImporter, PluginLoader } from "../../plugin/index.js";
import { runDoctorSecrets } from "./doctor-secrets.js";

/** `doctor secrets --env ci` with a `scope: "circleci"` entry (#3160): what the daily run would report. */
async function run(opts: { vault: Record<string, string>; circleci?: string[]; github?: boolean }) {
	const resolved = resolveConfig({
		name: "demo",
		providers: { secrets: "github", vault: "doppler" },
		repo: {
			secrets: {
				sync: [
					...(opts.github ? [{ environment: "ci", keys: ["API_KEY"] }] : []),
					{ environment: "ci", scope: "circleci", keys: ["HOLOCRON_STATUS_TOKEN"] },
				],
			},
		},
	} as unknown as Parameters<typeof resolveConfig>[0]);
	const listCircleci = vi.fn(async () => opts.circleci ?? []);
	const plugin = (capability: string, impl: object) =>
		({
			createPlugin: () => ({ name: capability, capabilities: { [capability]: () => impl } }),
		}) as unknown as Awaited<ReturnType<PluginImporter>>;
	const importer = vi.fn(async (pkg: string) => {
		if (pkg === "@theholocron/holocron-plugin-github") {
			return plugin("secrets", { providerName: "github", listSecrets: async () => ["API_KEY"] });
		}
		if (pkg === "@theholocron/holocron-plugin-doppler") {
			return plugin("vault", { providerName: "doppler", readEnvironment: async () => opts.vault });
		}
		if (pkg === "@theholocron/holocron-plugin-circleci") {
			return plugin("secrets", { providerName: "circleci", listSecrets: listCircleci });
		}
		throw new Error(`MODULE_NOT_FOUND: ${pkg}`);
	});
	const lines: string[] = [];
	const report = await runDoctorSecrets({
		loaded: { resolved, filepath: "/tmp/test/holocron.config.json" },
		context: { repoRoot: "/tmp/test", org: "acme" },
		loader: new PluginLoader(resolved, { repoRoot: "/tmp/test" }, importer as unknown as PluginImporter),
		environments: ["ci"],
		print: (l) => lines.push(stripVTControlCharacters(l)),
		logger: fakeLogger(),
	});
	return { report, listCircleci, out: lines.join("\n") };
}

describe("doctor secrets and a circleci entry", () => {
	it("stays green, and asks CircleCI nothing, while the token is not made yet", async () => {
		const { report, listCircleci, out } = await run({ vault: { API_KEY: "v" }, github: true });
		expect(report.rows.filter((r) => r.status === "fail")).toEqual([]);
		expect(report.rows.find((r) => r.id === "circleci-secrets")).toMatchObject({ status: "skip" });
		expect(out).toContain("0 MISSING");
		expect(listCircleci).not.toHaveBeenCalled();
	});

	it("fails when the vault holds it and the project does not", async () => {
		const { report } = await run({ vault: { HOLOCRON_STATUS_TOKEN: "v" } });
		expect(report.rows.filter((r) => r.status === "fail").map((r) => r.id)).toEqual(["circleci-secrets"]);
		expect(report.rows.some((r) => r.id === "secrets")).toBe(false);
	});

	it("is ok when the project has it, and the vault column counts the name as needed", async () => {
		const { report, out } = await run({
			vault: { HOLOCRON_STATUS_TOKEN: "v" },
			circleci: ["HOLOCRON_STATUS_TOKEN"],
		});
		expect(report.status).toBe("ok");
		expect(report.rows.map((r) => [r.id, r.status])).toEqual([["circleci-secrets", "ok"]]);
		expect(out).toMatch(/HOLOCRON_STATUS_TOKEN\s+ok/);
	});
});
