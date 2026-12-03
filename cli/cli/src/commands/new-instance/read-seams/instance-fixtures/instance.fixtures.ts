import type { CheckRow } from "@theholocron/kyber/ui";
import { vi } from "vitest";

import type { LoadedConfig, ResolvedHolocronConfig } from "../../../../config/index.js";
import type { PluginLoader, RuntimeContext, Vault } from "../../../../plugin/index.js";
import type { PluginToken } from "../../../auth/index.js";
import type { InstanceSession, ReadSeamPorts } from "../instance-seam-context/instance-seam-context.type.js";

/** Fakes for the read seams' tests: nothing here touches a vault, the network or a real config. */
export const APP_ENVIRONMENT = "theholocron/holocron - preview";
export const PROD_ENVIRONMENT = "theholocron/holocron - prod";

export const OK_ROW: CheckRow = { id: "x", title: "x", status: "ok", detail: "", problems: [] };

/** An app config that declares Sentinel's preview instance and the deploy filter for its Environment. */
export function appResolved(patch: Record<string, unknown> = {}): ResolvedHolocronConfig {
	return {
		providers: {
			deployment: {
				cardinality: "single",
				tuple: {
					provider: "vercel",
					packageName: "@theholocron/holocron-plugin-vercel",
					options: {
						domain: "sentinel.example.dev",
						instances: {
							preview: {
								project: "sentinel-preview",
								domain: "sentinel-preview.example.dev",
								generate: ["CRON_SECRET"],
								values: { HOLOCRON_ENVIRONMENT: "preview" },
								copy: ["HOLOCRON_AXIOM_ORG"],
							},
						},
					},
				},
			},
		},
		repo: {
			secrets: {
				deploy: [
					{
						environment: APP_ENVIRONMENT,
						prefix: "SENTINEL_",
						keys: [
							"CRON_SECRET",
							"HOLOCRON_AXIOM_ORG",
							"HOLOCRON_DISCORD_BOT_TOKEN",
							"HOLOCRON_ENVIRONMENT",
						],
					},
				],
			},
		},
		...patch,
	} as unknown as ResolvedHolocronConfig;
}

/** The repository root's config: the plugins that name the tokens, and the `githubApps` entry of the preview Environment. */
export function rootResolved(patch: Record<string, unknown> = {}): ResolvedHolocronConfig {
	return {
		providers: {
			notifications: {
				cardinality: "single",
				tuple: { provider: "discord", packageName: "@theholocron/holocron-plugin-discord", options: {} },
			},
			source: {
				cardinality: "single",
				tuple: { provider: "github", packageName: "@theholocron/holocron-plugin-github", options: {} },
			},
		},
		githubApps: [
			{
				name: "Sentinel - preview",
				manifest: "apps/sentinel/github-app.manifest.json",
				environment: APP_ENVIRONMENT,
			},
		],
		...patch,
	} as unknown as ResolvedHolocronConfig;
}

export const BOT_TOKEN: PluginToken = {
	envName: "HOLOCRON_DISCORD_BOT_TOKEN",
	keyringKey: "discord.bot",
	page: "https://discord.com/developers/applications",
};

/** A loader that has loaded already and holds `vault`, when one is given. */
export function fakeLoader(vault?: Partial<Vault>): PluginLoader {
	return {
		load: vi.fn(async () => undefined),
		has: (key: string) => key === "vault" && vault !== undefined,
		get: () => vault,
	} as unknown as PluginLoader;
}

export function loaded(resolved: ResolvedHolocronConfig, dir: string): LoadedConfig {
	return { filepath: `${dir}/holocron.config.ts`, resolved };
}

/** The real-shaped ports over fakes: one app, `sentinel`, and `comlink` beside it. */
export function fakePorts(patch: Partial<ReadSeamPorts> = {}, vault?: Partial<Vault>): ReadSeamPorts {
	return {
		resolveApp: vi.fn(async (name: string) => ({
			repoRoot: "/repo",
			names: ["comlink", "sentinel"],
			...(name === "sentinel"
				? {
						app: {
							name: "sentinel",
							path: "apps/sentinel",
							dir: "/repo/apps/sentinel",
							config: appResolved(),
						},
					}
				: {}),
		})),
		loadConfig: vi.fn(async (dir: string) => loaded(dir === "/repo" ? rootResolved() : appResolved(), dir)),
		applyResolvedConfig: vi.fn(),
		resolveEnvironment: vi.fn(async (layer: string) => `theholocron/holocron - ${layer}`),
		makeLoader: vi.fn(() => fakeLoader(vault)),
		providerTokens: vi.fn(() => async (provider: string) => (provider === "discord" ? [BOT_TOKEN] : [])),
		webhookRow: vi.fn(async () => ({ ...OK_ROW, id: "instance:webhook" })),
		instanceAppRows: vi.fn(async () => [{ ...OK_ROW, id: "instance:github-app" }]),
		instanceSecretsRow: vi.fn(async () => ({ ...OK_ROW, id: "instance:secrets" })),
		...patch,
	};
}

/** An opened session over the fake configs, for the seams that take one. */
export function fakeSession(vault?: Partial<Vault>): InstanceSession {
	const appContext: RuntimeContext = { repoRoot: "/repo/apps/sentinel", dryRun: false };
	const rootContext: RuntimeContext = { repoRoot: "/repo", dryRun: false };
	return {
		app: "sentinel",
		appLoaded: loaded(appResolved(), "/repo/apps/sentinel"),
		appContext,
		appLoader: fakeLoader(vault),
		rootLoaded: loaded(rootResolved(), "/repo"),
		rootContext,
		rootLoader: fakeLoader(),
	};
}
