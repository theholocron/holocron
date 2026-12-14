import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { loadConfig } from "../../config-system.js";

const REPO_ROOT = fileURLToPath(new URL("../../../../../../", import.meta.url));
const SENTINEL = fileURLToPath(new URL("../../../../../../apps/sentinel/", import.meta.url));
const SENTINEL_CONFIG = new URL("../../../../../../apps/sentinel/holocron.config.ts", import.meta.url);

/**
 * Sentinel's fully resolved config as it was before #1820 moved the Vercel `teamId` and the Checkly `accountId` out of
 * `apps/sentinel/holocron.config.ts` into `apps/sentinel/.holocron/org.ts` (produced by the loader on the unmoved config).
 */
/** The remote the layers are derived from (#2069); the real checkout's `origin` is never read. */
const gitExec = async () => "https://github.com/theholocron/holocron.git";
const SNAPSHOT = new URL("./sentinel-org-area.pre-move.snapshot.json", import.meta.url);

type RawConfig = {
	providers: { deployment: [string, Record<string, unknown>]; monitoring: [string, Record<string, unknown>] };
};

describe("the org area in this repo (#1820)", () => {
	it("keeps the org identifiers out of apps/sentinel/holocron.config.ts", async () => {
		const raw = (await import(/* @vite-ignore */ SENTINEL_CONFIG.href)).default as RawConfig;
		expect(raw.providers.deployment[1]).not.toHaveProperty("teamId");
		expect(raw.providers.monitoring[1]).not.toHaveProperty("accountId");
		expect(raw.providers.deployment[1]).toHaveProperty("domain", "sentinel.theholocron.dev");
	});

	it("holds the Checkly accountId once, in the root area, and Sentinel still gets it (#1829)", async () => {
		const own = (
			await import(
				/* @vite-ignore */ new URL("../../../../../../apps/sentinel/.holocron/org.ts", import.meta.url).href
			)
		).default as Record<string, unknown>;
		const shared = (
			await import(/* @vite-ignore */ new URL("../../../../../../.holocron/org.ts", import.meta.url).href)
		).default as Record<string, unknown>;
		expect(Object.keys(own)).toEqual(["vercel"]);
		expect(shared).toHaveProperty("checkly");
		const { resolved } = await loadConfig(SENTINEL, { gitExec });
		const monitoring = resolved.providers.monitoring as { tuple: { options: { accountId?: string } } };
		expect(monitoring.tuple.options.accountId).toBe((shared.checkly as { accountId: string }).accountId);
	});

	it("resolves Sentinel's config to exactly what it was before the move", async () => {
		const expected = JSON.parse(await readFile(SNAPSHOT, "utf8")) as { providers: Record<string, unknown> };
		// The one deliberate difference (#1827): the Cloudflare `accountId` is no longer a literal but comes from the
		// credential chain, so `tunnels` carries no options and the Environment that holds it is a `credentials` entry.
		// And the machine's own tokens: Sentinel reads the `Holocron` Environment first, as the root config does, so a
		// command run from here (`holocron dev`) finds the Cloudflare token before the keyring.
		const { tuple } = expected.providers.tunnels as { tuple: { options: Record<string, unknown> } };
		expect(tuple.options).toEqual({ accountId: expect.any(String) });
		// And the org's zone, which the root `.holocron/org.ts` fills into every `cloudflare` entry, Sentinel's included.
		tuple.options = { zone: "theholocron.dev" };
		const dns = expected.providers.dns as { tuple: { options: Record<string, unknown> } };
		expect(dns.tuple.options).toEqual({});
		dns.tuple.options = { zone: "theholocron.dev" };
		// And (#2063): the two literal Environments are one entry with none; the names are derived from the remote.
		expected.providers.credentials = {
			cardinality: "many",
			tuples: [{ provider: "1password", packageName: "@theholocron/holocron-plugin-1password", options: {} }],
		};
		// And (#2069): the vault and `dev` name a layer, so their Environment is derived: `prod` and `dev`.
		const vault = expected.providers.vault as { tuple: { options: Record<string, unknown> } };
		expect(vault.tuple.options).toEqual({ environment: "Sentinel" });
		vault.tuple.options = { environment: "theholocron/holocron - prod" };
		const devBlock = (expected as unknown as { dev: { environment: string } }).dev;
		expect(devBlock.environment).toBe("Sentinel - dev");
		devBlock.environment = "theholocron/holocron - dev";
		// And the development App's installations stay suspended except while `holocron dev` runs (`dev.suspendWhenIdle`).
		expect((devBlock as { suspendWhenIdle?: boolean }).suspendWhenIdle).toBeUndefined();
		(devBlock as { suspendWhenIdle?: boolean }).suspendWhenIdle = true;
		// Another (#1874): Sentinel's logger reads its Axiom dataset from `SENTINEL_AXIOM_DATASET`, the per-service name,
		// instead of the bare `AXIOM_DATASET`.
		const { logging, required } = (
			expected as unknown as { dev: { serve: { logging: { datasetVar: string }; required: string[] } } }
		).dev.serve;
		expect(logging.datasetVar).toBe("AXIOM_DATASET");
		logging.datasetVar = "SENTINEL_AXIOM_DATASET";
		// And another (#1864): the App's id and key are `SENTINEL_GITHUB_APP_ID` and `SENTINEL_GITHUB_APP_PRIVATE_KEY`,
		// GitHub reserving the `GITHUB_` prefix for its own secrets.
		expect(required).toEqual(["GITHUB_APP_ID", "GITHUB_APP_PRIVATE_KEY", "SENTINEL_WEBHOOK_SECRET"]);
		required.splice(0, 2, "SENTINEL_GITHUB_APP_ID", "SENTINEL_GITHUB_APP_PRIVATE_KEY");
		const { resolved } = await loadConfig(SENTINEL, { gitExec });
		// And the deployment key filter (#2061): `repo.secrets.deploy` says which keys the Vercel sync may send.
		expect(resolved.repo?.secrets?.deploy).toEqual([
			{
				environment: "theholocron/holocron - prod",
				prefix: "SENTINEL_",
				// And (#3210): production runs the crons, so it takes `CRON_SECRET` again.
				keys: ["CRON_SECRET", "HOLOCRON_AXIOM_ORG", "HOLOCRON_DISCORD_BOT_TOKEN", "HOLOCRON_USER_SYNC_TOKEN"],
			},
			// And the preview instance's own entry (#2662): its own Environment, with `CRON_SECRET` for a call by hand.
			{
				environment: "theholocron/holocron - preview",
				prefix: "SENTINEL_",
				keys: [
					"CRON_SECRET",
					"HOLOCRON_AXIOM_ORG",
					"HOLOCRON_DISCORD_BOT_TOKEN",
					"HOLOCRON_ENVIRONMENT",
					"HOLOCRON_USER_SYNC_TOKEN",
				],
			},
		]);
		delete resolved.repo;
		// And the Postman collection (#2172): Sentinel's `tooling` provider pushes its collection and environment to
		// the shared `Holocron` workspace, which did not exist before the move.
		const providers = resolved.providers as unknown as Record<string, unknown>;
		expect(providers.tooling).toEqual({
			cardinality: "many",
			tuples: [
				{
					provider: "postman",
					packageName: "@theholocron/holocron-plugin-postman",
					options: {
						workspace: "Holocron",
						collectionFiles: ["api/webhook.collection.json"],
						envFiles: ["api/webhook.environment.json"],
					},
				},
				// And the same files for Bruno, which reads them as Bruno JSON files when `export requests` writes them.
				{
					provider: "bruno",
					packageName: "@theholocron/holocron-plugin-bruno",
					options: {
						collectionFiles: ["api/webhook.collection.json"],
						envFiles: ["api/webhook.environment.json"],
					},
				},
			],
		});
		delete providers.tooling;
		// And the preview instance (#2663): a project of its own beside production's, which the `deployment` options name.
		const deploymentOptions = (providers.deployment as { tuple: { options: Record<string, unknown> } }).tuple
			.options;
		// With where its secrets come from (#2679): made up, constants and copied from `prod`.
		expect(deploymentOptions.instances).toEqual({
			preview: {
				project: "sentinel-preview",
				domain: "sentinel-preview.theholocron.dev",
				generate: ["CRON_SECRET"],
				values: { HOLOCRON_ENVIRONMENT: "preview", SENTINEL_DEFAULT_BRANCH: "alpha" },
				copy: ["HOLOCRON_AXIOM_ORG", "SENTINEL_REPO"],
			},
		});
		delete deploymentOptions.instances;
		// And (#3210): no `crons` option, so production runs them, the default.
		expect(deploymentOptions.crons).toBeUndefined();
		// And (#2302): each of Sentinel's two checks carries the tag a dashboard and the status page pick it by.
		const checks = (
			providers.monitoring as {
				tuple: { options: { checks: { name: string; tags?: string[]; frequency?: number }[] } };
			}
		).tuple.options.checks;
		for (const check of checks) {
			expect(check.tags).toEqual(["sentinel"]);
			delete check.tags;
			// And (#3283): the uptime check runs every 15 minutes, the signature check hourly (Checkly's free plan counts runs).
			expect(check.frequency).toBe(check.name === "Sentinel webhook uptime" ? 15 : 60);
			delete check.frequency;
		}
		// The release-time `deploy` task (`on: release, channel: alpha`) is gone (#2665): it deployed `alpha` code to the
		// production project. Production deploys after a stable release on `main`, behind an approval, and `alpha` goes to
		// the preview instance, both from workflows of their own.
		const tasksBefore = (expected as unknown as { tasks: { name?: string; with?: Record<string, unknown> }[] })
			.tasks;
		const releaseDeploy = tasksBefore.findIndex((task) => task.name === "deploy");
		expect(tasksBefore[releaseDeploy]?.with).toEqual({ on: "release", channel: "alpha" });
		tasksBefore.splice(releaseDeploy, 1);
		// And (#3176): the root `astromech.config.ts` adds the manual CircleCI backup switch.
		(tasksBefore as unknown as string[]).push("switch-circleci");
		// The tasks whose checks Sentinel posts carry `sentinel: true` (#2263); here, the two the root `astromech.config.ts` adds.
		for (const task of (expected as unknown as { tasks: { name?: string; sentinel?: boolean }[] }).tasks) {
			if (task.name === "validate:specs" || task.name === "validate:docs") task.sentinel = true;
		}
		// The other deliberate difference (#1727): the loader sets `domain` from the shared root org area, so Sentinel's
		// resolved config now carries the org's zone, which it did not before.
		expect(resolved.domain).toBe("theholocron.dev");
		// And (#2512): Sentinel's own org file declares no `issueTypes`, so it inherits the root's five (the key is the
		// organization's, not the app's); the list is checked in `load-config-issue-types.test.ts`.
		expect(resolved.issueTypes?.map((type) => type.name)).toEqual(["Bug", "Feature", "Task", "Epic", "Spike"]);
		// And (#3208): a preview is built only for a pull request labelled `preview`.
		const previewDeploy = tasksBefore.find((task) => task.name === "deploy-preview")!;
		previewDeploy.with = { ...previewDeploy.with, label: "preview" };
		expect(JSON.parse(JSON.stringify({ ...resolved, domain: undefined, issueTypes: undefined }))).toEqual(expected);
	});

	it("spells the zone once, in the root area, and every config and area file gets it from there (#1727)", async () => {
		const shared = (
			await import(/* @vite-ignore */ new URL("../../../../../../.holocron/org.ts", import.meta.url).href)
		).default as { domain: string };
		const own = (
			await import(
				/* @vite-ignore */ new URL("../../../../../../apps/sentinel/.holocron/org.ts", import.meta.url).href
			)
		).default as Record<string, unknown>;
		expect(shared.domain).toBe("theholocron.dev");
		expect(own).not.toHaveProperty("domain");
		const root = await loadConfig(REPO_ROOT, { gitExec });
		expect(root.resolved.domain).toBe(shared.domain);
		const wiki = root.resolved.providers.wiki as unknown as { tuple: { options: { domain: string } } };
		expect(wiki.tuple.options.domain).toBe(`wiki.${shared.domain}`);
		const raw = (
			await import(/* @vite-ignore */ new URL("../../../../../../holocron.config.ts", import.meta.url).href)
		).default as Record<string, unknown>;
		expect(raw).not.toHaveProperty("domain");
		const sentinel = await loadConfig(SENTINEL, { gitExec });
		expect(sentinel.resolved.domain).toBe(shared.domain);
		const dev = sentinel.resolved.dev as { tunnel: { hostname: string } };
		expect(dev.tunnel.hostname).toBe(`sentinel-dev.${shared.domain}`);
		const notifications = root.resolved.providers.notifications as unknown as {
			tuples: { options: { layout: { relay: { host: string }; links: { hostedUrl: string } } } }[];
		};
		const layout = notifications.tuples[0]!.options.layout;
		expect(layout.relay.host).toBe(`comlink.${shared.domain}`);
		expect(layout.links.hostedUrl).toBe(`https://sentinel.${shared.domain}`);
	});

	it("resolves the root config's Checkly entry to what it was before the move", async () => {
		const { resolved } = await loadConfig(REPO_ROOT, { gitExec });
		expect(resolved.providers.monitoring).toEqual({
			cardinality: "single",
			tuple: {
				provider: "checkly",
				packageName: "@theholocron/holocron-plugin-checkly",
				options: {
					accountId: "fb82859a-4f62-4773-8404-db0f29f9262c",
					// And (#2302): the docs site's check, the one declared at the root.
					checks: [
						{
							name: "Docs",
							url: "https://docs.theholocron.dev/holocron/",
							locations: ["us-east-1"],
							// And (#3283): every check declares how often it runs.
							frequency: 60,
							tags: ["docs"],
							assertions: [{ source: "status_code", comparison: "equals", target: "200" }],
						},
					],
					// And (#2302): the dashboard over the checks tagged for each component.
					dashboards: expect.any(Array),
					// And (#2302): the status page, which spans the apps, is the root config's own.
					statusPages: expect.any(Array),
					// And (#2359): the heartbeats of the scheduled workflows.
					heartbeats: expect.any(Array),
				},
			},
		});
	});

	it("fills the Sentry org slug into the root config's errors entry from the area, not inline (#1727)", async () => {
		const raw = (
			await import(/* @vite-ignore */ new URL("../../../../../../holocron.config.ts", import.meta.url).href)
		).default as { providers: { errors: unknown } };
		expect(raw.providers.errors).toBe("sentry");
		const { resolved } = await loadConfig(REPO_ROOT, { gitExec });
		expect(resolved.providers.errors).toEqual({
			cardinality: "single",
			tuple: {
				provider: "sentry",
				packageName: expect.any(String),
				options: { org: "theholocron" },
			},
		});
	});
});
