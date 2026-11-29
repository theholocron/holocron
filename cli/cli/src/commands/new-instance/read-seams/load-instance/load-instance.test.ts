import { ConfigError } from "@theholocron/kyber/config";
import { describe, expect, it, vi } from "vitest";

import {
	APP_ENVIRONMENT,
	appResolved,
	BOT_TOKEN,
	fakePorts,
	fakeSession,
	loaded,
	PROD_ENVIRONMENT,
	rootResolved,
} from "../instance-fixtures/instance.fixtures.js";
import { loadInstance } from "./load-instance.js";

async function refusal(run: () => Promise<unknown>): Promise<ConfigError> {
	const err = await run().catch((e: unknown) => e);
	expect(err).toBeInstanceOf(ConfigError);
	return err as ConfigError;
}

/** A session whose app config is `resolved`, the rest as in the fixtures. */
function sessionWith(resolved: ReturnType<typeof appResolved>, root = rootResolved()) {
	const session = fakeSession();
	return {
		...session,
		appLoaded: loaded(resolved, "/repo/apps/sentinel"),
		rootLoaded: loaded(root, "/repo"),
	};
}

describe("loadInstance", () => {
	it("reads the preview instance of Sentinel: project, domain, sources, filter, Environments, App and tokens", async () => {
		const ports = fakePorts();
		const setup = await loadInstance({ app: "sentinel", target: "preview", session: fakeSession(), ports });
		expect(setup).toEqual({
			app: "sentinel",
			target: "preview",
			layer: "preview",
			project: "sentinel-preview",
			domain: "sentinel-preview.example.dev",
			environment: APP_ENVIRONMENT,
			copyEnvironment: PROD_ENVIRONMENT,
			declaration: {
				generate: ["CRON_SECRET"],
				values: { HOLOCRON_ENVIRONMENT: "preview" },
				copy: ["HOLOCRON_AXIOM_ORG"],
			},
			filter: {
				keys: ["CRON_SECRET", "HOLOCRON_AXIOM_ORG", "HOLOCRON_DISCORD_BOT_TOKEN", "HOLOCRON_ENVIRONMENT"],
				prefixes: ["SENTINEL_"],
			},
			appNames: ["SENTINEL_GITHUB_APP_ID", "SENTINEL_GITHUB_APP_PRIVATE_KEY", "SENTINEL_WEBHOOK_SECRET"],
			appInstance: "Sentinel - preview",
			tokens: [BOT_TOKEN],
		});
		expect(ports.resolveEnvironment).toHaveBeenCalledWith("preview", "/repo/apps/sentinel");
		expect(ports.resolveEnvironment).toHaveBeenCalledWith("prod", "/repo/apps/sentinel");
	});

	it("reads each provider's tokens once, from the root's and the app's providers, and skips a plugin it cannot read", async () => {
		const read = vi.fn(async (provider: string) => {
			if (provider === "github") throw new Error("not built");
			return provider === "discord" ? [BOT_TOKEN] : [];
		});
		const ports = fakePorts({ providerTokens: vi.fn(() => read) });
		const setup = await loadInstance({ app: "sentinel", target: "preview", session: fakeSession(), ports });
		expect(setup.tokens).toEqual([BOT_TOKEN]);
		expect(read.mock.calls.map(([provider]) => provider)).toEqual(["discord", "github", "vercel"]);
	});

	it("leaves the domain out when the instance names none", async () => {
		const options = (appResolved().providers.deployment as never as { tuple: { options: Record<string, unknown> } })
			.tuple.options;
		const bare = appResolved({
			providers: {
				deployment: {
					cardinality: "single",
					tuple: {
						provider: "vercel",
						packageName: "p",
						options: { ...options, instances: { preview: { project: "sentinel-preview" } } },
					},
				},
			},
		});
		const setup = await loadInstance({
			app: "sentinel",
			target: "preview",
			session: sessionWith(bare),
			ports: fakePorts(),
		});
		expect(setup).not.toHaveProperty("domain");
		expect(setup.project).toBe("sentinel-preview");
	});

	it("has no App names and no instance name when the root declares no App for the Environment", async () => {
		for (const githubApps of [undefined, [{ name: "Other", manifest: "m", environment: "elsewhere - preview" }]]) {
			const root = rootResolved({ githubApps });
			const setup = await loadInstance({
				app: "sentinel",
				target: "preview",
				session: sessionWith(appResolved(), root),
				ports: fakePorts(),
			});
			expect(setup.appNames).toEqual([]);
			expect(setup).not.toHaveProperty("appInstance");
		}
	});

	it("refuses a target that is not preview, saying production is the app itself", async () => {
		const err = await refusal(() =>
			loadInstance({ app: "sentinel", target: "production", session: fakeSession(), ports: fakePorts() })
		);
		expect(err.message).toMatch(/makes the preview instance .*production is the app itself/);
	});

	it("refuses an environment an app is never deployed to, with parseAppEnv's own reason", async () => {
		const err = await refusal(() =>
			loadInstance({ app: "sentinel", target: "ci", session: fakeSession(), ports: fakePorts() })
		);
		expect(err.message).toMatch(/not an environment an app is deployed or synced to/);
	});

	it("refuses an app with no deployment provider", async () => {
		const err = await refusal(() =>
			loadInstance({
				app: "sentinel",
				target: "preview",
				session: sessionWith(appResolved({ providers: {} })),
				ports: fakePorts(),
			})
		);
		expect(err.message).toBe("sentinel declares no `deployment` provider, so it has no instance to make");
	});

	it("refuses an app whose deployment declares no preview instance", async () => {
		const resolved = appResolved({
			providers: {
				deployment: {
					cardinality: "single",
					tuple: { provider: "vercel", packageName: "p", options: { domain: "d" } },
				},
			},
		});
		const err = await refusal(() =>
			loadInstance({ app: "sentinel", target: "preview", session: sessionWith(resolved), ports: fakePorts() })
		);
		expect(err.message).toMatch(/sentinel declares no preview instance/);
	});

	it.each([
		["no repo block", { repo: undefined }],
		["no secrets block", { repo: {} }],
		[
			"no entry for the Environment",
			{ repo: { secrets: { deploy: [{ environment: "other - preview", keys: ["A"] }] } } },
		],
	])("refuses a config with %s, because the instance's secrets cannot be classified", async (_name, patch) => {
		const err = await refusal(() =>
			loadInstance({
				app: "sentinel",
				target: "preview",
				session: sessionWith(appResolved(patch)),
				ports: fakePorts(),
			})
		);
		expect(err.message).toBe(
			`sentinel: \`repo.secrets.deploy\` has no entry for ${APP_ENVIRONMENT}, so the instance's secrets cannot be classified`
		);
	});

	it("passes on a ConfigError from a malformed declaration", async () => {
		const options = { instances: { preview: { project: "p", generate: ["NOT_MADE_UP_BY_THE_CLI"] } } };
		const resolved = appResolved({
			providers: {
				deployment: { cardinality: "single", tuple: { provider: "vercel", packageName: "p", options } },
			},
		});
		const err = await refusal(() =>
			loadInstance({ app: "sentinel", target: "preview", session: sessionWith(resolved), ports: fakePorts() })
		);
		expect(err.message).toMatch(/does not make up/);
	});
});
