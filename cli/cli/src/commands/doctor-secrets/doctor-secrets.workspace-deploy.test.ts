import { stripVTControlCharacters } from "node:util";

import { fakeLogger } from "@theholocron/observability/testing";
import { describe, expect, it, vi } from "vitest";

import { resolveConfig } from "../../config/index.js";
import { type PluginImporter, PluginLoader } from "../../plugin/index.js";
import type { WorkspaceConfig } from "../workspace-configs/index.js";
import { runDoctorSecrets } from "./doctor-secrets.js";
import type { DoctorEnvironment } from "./doctor-secrets.type.js";

type Raw = Parameters<typeof resolveConfig>[0];

const CI = "acme/demo - ci";
const PROD = "acme/demo - prod";
const PREVIEW = "acme/demo - preview";

// The root syncs one token from each layer (this repo's `repo.secrets.sync`); no deploy list of its own.
const sync = [
	{ environment: CI, keys: ["HOLOCRON_VERCEL_TOKEN"] },
	{ environment: PROD, scope: "env=sentinel-production", keys: ["HOLOCRON_VERCEL_TOKEN"] },
	{ environment: PREVIEW, scope: "env=sentinel-preview", keys: ["HOLOCRON_VERCEL_TOKEN"] },
];

const held: Record<string, string[]> = {
	[CI]: ["HOLOCRON_VERCEL_TOKEN"],
	[PROD]: [
		"HOLOCRON_VERCEL_TOKEN",
		"COMLINK_SENTRY_SECRET",
		"HOLOCRON_DISCORD_BOT_TOKEN",
		"SENTINEL_CI_AGGREGATE",
		"SENTINEL_DEFAULT_BRANCH",
		"SENTINEL_GITHUB_APP_ID",
		"SENTINEL_SENTRY_DSN",
		"HOLOCRON_AXIOM_DATASET",
		"HOLOCRON_AXIOM_TOKEN",
	],
	[PREVIEW]: [
		"HOLOCRON_VERCEL_TOKEN",
		"CRON_SECRET",
		"HOLOCRON_DISCORD_BOT_TOKEN",
		"HOLOCRON_USER_SYNC_TOKEN",
		"SENTINEL_DEFAULT_BRANCH",
		"SENTINEL_GITHUB_APP_ID",
		"SENTINEL_SENTRY_DSN",
	],
};

const sentinel: WorkspaceConfig = {
	path: "apps/sentinel",
	dir: "/tmp/test/apps/sentinel",
	resolved: resolveConfig({
		name: "sentinel",
		providers: {},
		repo: {
			secrets: {
				deploy: [
					{
						environment: PROD,
						prefix: "SENTINEL_",
						keys: ["HOLOCRON_DISCORD_BOT_TOKEN", "HOLOCRON_USER_SYNC_TOKEN"],
					},
					{
						environment: PREVIEW,
						prefix: "SENTINEL_",
						keys: ["CRON_SECRET", "HOLOCRON_DISCORD_BOT_TOKEN", "HOLOCRON_USER_SYNC_TOKEN"],
					},
				],
			},
		},
	} as unknown as Raw),
};
const comlink: WorkspaceConfig = {
	path: "apps/comlink",
	dir: "/tmp/test/apps/comlink",
	resolved: resolveConfig({
		name: "comlink",
		providers: {},
		repo: { secrets: { deploy: [{ environment: PROD, prefix: "COMLINK_" }] } },
	} as unknown as Raw),
};

async function run(
	environments: DoctorEnvironment[] | undefined,
	workspaceConfigs: (root: string) => Promise<WorkspaceConfig[]>
) {
	const resolved = resolveConfig({
		name: "demo",
		providers: { secrets: "github", source: "github", vault: "1password" },
		repo: { secrets: { sync } },
	} as unknown as Raw);
	const readEnvironment = vi.fn(async (id: string) =>
		Object.fromEntries((held[id] ?? []).map((name) => [name, "value"]))
	);
	const importer = vi.fn(async (pkg: string) => {
		if (pkg === "@theholocron/holocron-plugin-github") {
			return {
				createPlugin: () => ({
					name: "gh",
					capabilities: {
						secrets: () => ({
							providerName: "github",
							listSecrets: async () => ["HOLOCRON_VERCEL_TOKEN"],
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
	const walk = vi.fn(workspaceConfigs);
	const report = await runDoctorSecrets({
		loaded: { resolved, filepath: "/tmp/test/holocron.config.json" },
		context: { repoRoot: "/tmp/test", org: "acme" },
		loader: new PluginLoader(resolved, { repoRoot: "/tmp/test" }, importer as unknown as PluginImporter),
		credentialsLoader: new PluginLoader(
			resolved,
			{ repoRoot: "/tmp/test" },
			importer as unknown as PluginImporter,
			{ readCredentials: false }
		),
		importer: async () => ({}),
		gitExec: async () => "git@github.com:acme/demo.git\n",
		print: (l) => lines.push(stripVTControlCharacters(l)),
		logger: fakeLogger(),
		width: 200,
		strict: true,
		workspaceConfigs: walk,
		...(environments ? { environments } : {}),
	});
	const extra = (id: string) =>
		report.rows
			.find((r) => r.id.startsWith("extra:") && r.id.includes(id))
			?.detail?.replace(/^.*: /, "")
			.split(", ")
			.sort();
	return { report, extra, walk, read: readEnvironment.mock.calls.map(([id]) => id) };
}

describe("doctor secrets counts the names a workspace package's deploy list feeds", () => {
	it("leaves only the two Axiom names extra in prod, and nothing extra in preview", async () => {
		const { extra, report } = await run(["prod", "preview"], async () => [sentinel, comlink]);
		expect(extra(":" + PROD)).toEqual(["HOLOCRON_AXIOM_DATASET", "HOLOCRON_AXIOM_TOKEN"]);
		expect(extra(":" + PREVIEW)).toBeUndefined();
		expect(report.rows.some((r) => r.id.startsWith("workspace-deploy:"))).toBe(false);
	});

	it("reports every name as extra when no package feeds it (the root alone, as before)", async () => {
		const { extra } = await run(["prod", "preview"], async () => []);
		expect(extra(":" + PROD)).toHaveLength(8);
		expect(extra(":" + PREVIEW)).toHaveLength(6);
	});

	it("does not count a list for another layer", async () => {
		const { extra } = await run(["prod"], async () => [
			{
				...sentinel,
				resolved: resolveConfig({
					name: "sentinel",
					providers: {},
					repo: { secrets: { deploy: [{ environment: PREVIEW, prefix: "SENTINEL_" }] } },
				} as unknown as Raw),
			},
		]);
		expect(extra(":" + PROD)).toContain("SENTINEL_CI_AGGREGATE");
	});

	it("takes a keys-only list from two packages, each feeding different names", async () => {
		const only = (path: string, keys: string[]): WorkspaceConfig => ({
			path,
			dir: `/tmp/test/${path}`,
			resolved: resolveConfig({
				name: path,
				providers: {},
				repo: { secrets: { deploy: [{ environment: PROD, keys }] } },
			} as unknown as Raw),
		});
		const { extra } = await run(["prod"], async () => [
			only("apps/a", ["SENTINEL_CI_AGGREGATE"]),
			only("apps/b", ["COMLINK_SENTRY_SECRET"]),
		]);
		const names = extra(":" + PROD)!;
		expect(names).not.toContain("SENTINEL_CI_AGGREGATE");
		expect(names).not.toContain("COMLINK_SENTRY_SECRET");
		expect(names).toContain("SENTINEL_GITHUB_APP_ID");
	});

	it("turns a package whose config cannot be read into one skipped row", async () => {
		const { report } = await run(["prod"], async () => [
			{ path: "apps/broken", dir: "/tmp/test/apps/broken", error: "boom" },
		]);
		const row = report.rows.find((r) => r.id === "workspace-deploy:apps/broken");
		expect(row?.status).toBe("skip");
		expect(row?.detail).toContain("boom");
	});

	it("--env ci reads no workspace config and no other layer's Environment", async () => {
		const { walk, read } = await run(["ci"], async () => [sentinel, comlink]);
		expect(walk).not.toHaveBeenCalled();
		expect(read).not.toContain(PROD);
		expect(read).not.toContain(PREVIEW);
	});

	it("--env prod reads the workspace once", async () => {
		const { walk } = await run(["prod"], async () => [sentinel]);
		expect(walk).toHaveBeenCalledTimes(1);
		expect(walk).toHaveBeenCalledWith("/tmp/test");
	});
});
