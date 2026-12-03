import { stripVTControlCharacters } from "node:util";

import { fakeLogger } from "@theholocron/observability/testing";
import { describe, expect, it, vi } from "vitest";

import { resolveConfig } from "../../config/index.js";
import { type PluginImporter, PluginLoader } from "../../plugin/index.js";
import { runDoctorSecrets } from "./doctor-secrets.js";
import type { DoctorEnvironment } from "./doctor-secrets.type.js";

type Raw = Parameters<typeof resolveConfig>[0];

const CI = "acme/demo - ci";
const PROD = "acme/demo - prod";
const PREVIEW = "acme/demo - preview";

// The shape of this repo's `repo.secrets.sync` (#2745): the `ci` layer's secrets, and one Vercel token for each of the two
// Sentinel Environments, each from its own layer. Every entry lists its `keys`, so none needs the vault to be listed.
const sync = [
	{ environment: CI, keys: ["HOLOCRON_VERCEL_TOKEN"] },
	{ environment: PROD, scope: "env=sentinel-production", keys: ["HOLOCRON_VERCEL_TOKEN"] },
	{ environment: PREVIEW, scope: "env=sentinel-preview", keys: ["HOLOCRON_VERCEL_TOKEN"] },
];

async function run(held: Record<string, string[]>, environments: DoctorEnvironment[]) {
	const resolved = resolveConfig({
		name: "demo",
		providers: { secrets: "github", source: "github", vault: "1password" },
		repo: { secrets: { sync } },
	} as unknown as Raw);
	const readEnvironment = vi.fn(async (id: string) => ({ HOLOCRON_VERCEL_TOKEN: `value-of-${id}` }));
	const importer = vi.fn(async (pkg: string) => {
		if (pkg === "@theholocron/holocron-plugin-github") {
			return {
				createPlugin: () => ({
					name: "gh",
					capabilities: {
						secrets: () => ({
							providerName: "github",
							listSecrets: async (scope: { kind: string }) => held[scope.kind] ?? [],
						}),
						source: () => ({
							providerName: "github",
							listVariables: async () => ({}),
							listOrgVariables: async () => ({}),
						}),
					},
				}),
			} as unknown as Awaited<ReturnType<PluginImporter>>;
		}
		if (pkg === "@theholocron/holocron-plugin-1password") {
			return {
				createPlugin: () => ({
					name: "op",
					capabilities: { vault: () => ({ providerName: "1password", readEnvironment }) },
				}),
			} as unknown as Awaited<ReturnType<PluginImporter>>;
		}
		throw new Error(`MODULE_NOT_FOUND: ${pkg}`);
	});
	const lines: string[] = [];
	const report = await runDoctorSecrets({
		loaded: { resolved, filepath: "/tmp/test/holocron.config.json" },
		context: { repoRoot: "/tmp/test", org: "acme" },
		loader: new PluginLoader(resolved, { repoRoot: "/tmp/test" }, importer as unknown as PluginImporter),
		credentialsLoader: new PluginLoader(
			resolved,
			{ repoRoot: "/tmp/test" },
			importer as unknown as PluginImporter,
			{
				readCredentials: false,
			}
		),
		importer: async () => ({}),
		gitExec: async () => "git@github.com:acme/demo.git\n",
		print: (l) => lines.push(stripVTControlCharacters(l)),
		logger: fakeLogger(),
		width: 200,
		environments,
	});
	return { report, lines, read: readEnvironment.mock.calls.map(([id]) => id) };
}

describe("doctor secrets with Environment-scoped sync entries of the prod and preview layers", () => {
	it("--env ci reads no Environment of another layer, and expects both GitHub Environments' secrets", async () => {
		const { report, read, lines } = await run(
			{ repo: ["HOLOCRON_VERCEL_TOKEN"], environment: ["HOLOCRON_VERCEL_TOKEN"] },
			["ci"]
		);
		// The scheduled `check-tokens` run holds a service account that sees `ci` only.
		expect(read).not.toContain(PROD);
		expect(read).not.toContain(PREVIEW);
		expect(read).toContain(CI);
		const ids = report.rows.map((row) => row.id);
		expect(ids).toContain("env-secrets-sentinel-production");
		expect(ids).toContain("env-secrets-sentinel-preview");
		expect(report.status).toBe("ok");
		expect(lines.join("\n")).toContain("env sentinel-production");
	});

	it("fails when an Environment secret is missing", async () => {
		const { report } = await run({ repo: ["HOLOCRON_VERCEL_TOKEN"], environment: [] }, ["ci"]);
		const row = report.rows.find((r) => r.id === "env-secrets-sentinel-preview");
		expect(row?.status).toBe("fail");
		expect(report.status).toBe("fail");
	});

	it("--env prod reads the prod Environment and not the preview one", async () => {
		const { read } = await run({}, ["prod"]);
		expect(read).toContain(PROD);
		expect(read).not.toContain(PREVIEW);
		expect(read).not.toContain(CI);
	});

	it("--env ci,preview reads the preview Environment as its own layer", async () => {
		const { read } = await run({ repo: ["HOLOCRON_VERCEL_TOKEN"] }, ["ci", "preview"]);
		expect(read).toContain(PREVIEW);
		expect(read).not.toContain(PROD);
	});
});
