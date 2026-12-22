import { describe, expect, it, vi } from "vitest";

import type { LoadedConfig, ResolvedHolocronConfig, ResolvedTuple } from "../../config/index.js";
import type { PluginLoader, RuntimeContext } from "../../plugin/index.js";
import type { AppEnv } from "../app-env/index.js";
import type { WorkspaceApp } from "../resolve-app/index.js";
import { runAppDeploy } from "./app-deploy.js";
import type { RunAppDeployInput } from "./app-deploy.type.js";

const tuple = (provider: string, options: Record<string, unknown> = {}): ResolvedTuple => ({
	provider,
	packageName: `p-${provider}`,
	options,
});
const configOf = (providers: object) => ({ providers }) as unknown as ResolvedHolocronConfig;
const sentinelConfig = configOf({
	deployment: { cardinality: "single", tuple: tuple("vercel", { domain: "sentinel.example" }) },
});
const app = (over: Partial<WorkspaceApp> = {}): WorkspaceApp => ({
	name: "sentinel",
	path: "apps/sentinel",
	dir: "/r/apps/sentinel",
	config: sentinelConfig,
	...over,
});
const production: AppEnv = { targets: ["production"] };
const everything: AppEnv = { targets: ["production", "preview"] };

/** Fakes for every seam; `run()` calls `runAppDeploy` with them, `over` replacing any. */
function setup({ domains = ["sentinel.example"], hasDeployment = true, dryRun = false } = {}) {
	const deployment = { providerName: "vercel", listDomains: vi.fn(async (_project: string) => domains) };
	const loader = {
		load: vi.fn(async () => {}),
		has: vi.fn(() => hasDeployment),
		get: vi.fn(() => deployment),
	} as unknown as PluginLoader;
	const load = vi.fn(async () => ({
		loaded: { resolved: sentinelConfig } as unknown as LoadedConfig,
		context: { repoRoot: "/r/apps/sentinel", dryRun } as RuntimeContext,
		loader,
	}));
	const fakes = {
		load,
		print: vi.fn(),
		build: vi.fn(() => ({ status: "built" as const })),
		stage: vi.fn((_input: object) => ({ status: "ok" as const, outDir: "/r/apps/sentinel/.vercel-deploy" })),
		deployFiles: vi.fn(async (_input: object) => ({ deployment: null, status: "ok" as const })),
		deployGit: vi.fn(async (_input: object) => ({ deployment: null, status: "ok" as const })),
	};
	const run = (over: Partial<RunAppDeployInput> = {}) =>
		runAppDeploy({ app: app(), env: production, ...fakes, ...over } as RunAppDeployInput);
	return { ...fakes, loader, deployment, run };
}

describe("runAppDeploy", () => {
	it("builds, stages and deploys to production, in the project named for the app", async () => {
		const s = setup();
		expect(await s.run()).toEqual({ status: "ok", message: "sentinel deployed to production" });
		expect(s.deployment.listDomains).toHaveBeenCalledWith("sentinel");
		expect(s.build).toHaveBeenCalledWith("/r/apps/sentinel");
		expect(s.stage).toHaveBeenCalledWith(expect.objectContaining({ packageDir: "/r/apps/sentinel" }));
		expect(s.deployFiles).toHaveBeenCalledTimes(1);
		expect(s.deployFiles).toHaveBeenCalledWith(
			expect.objectContaining({
				projectId: "sentinel",
				dir: "/r/apps/sentinel/.vercel-deploy",
				target: "production",
			})
		);
	});

	it("deploys a preview after production for both environments, with no target", async () => {
		const s = setup();
		await s.run({ env: everything });
		expect(s.deployFiles).toHaveBeenCalledTimes(2);
		expect(s.deployFiles.mock.calls[0]![0]).toHaveProperty("target", "production");
		expect(s.deployFiles.mock.calls[1]![0]).not.toHaveProperty("target");
	});

	describe("an app that declares a preview instance", () => {
		const withInstance = app({
			config: configOf({
				deployment: {
					cardinality: "single",
					tuple: tuple("vercel", {
						domain: "sentinel.example",
						instances: { preview: { project: "sentinel-preview", domain: "preview.example" } },
					}),
				},
			}),
		});

		it("deploys preview to the instance's own project as its production, from a payload without the crons", async () => {
			const s = setup();
			s.stage.mockImplementation(((input: { outDir?: string }) => ({
				status: "ok" as const,
				outDir: input.outDir ?? "/r/apps/sentinel/.vercel-deploy",
			})) as never);
			s.deployment.listDomains.mockImplementation(async (project: string) =>
				project === "sentinel-preview" ? ["preview.example"] : ["sentinel.example"]
			);
			const report = await s.run({ app: withInstance, env: everything });
			expect(report.status).toBe("ok");
			expect(s.stage).toHaveBeenCalledTimes(2);
			expect(s.stage.mock.calls[0]![0]).not.toHaveProperty("omitCrons");
			expect(s.stage.mock.calls[1]![0]).toMatchObject({
				omitCrons: true,
				outDir: "/r/apps/sentinel/.vercel-deploy-no-crons",
			});
			expect(s.deployFiles.mock.calls[0]![0]).toMatchObject({
				projectId: "sentinel",
				dir: "/r/apps/sentinel/.vercel-deploy",
				target: "production",
			});
			expect(s.deployFiles.mock.calls[1]![0]).toMatchObject({
				projectId: "sentinel-preview",
				dir: "/r/apps/sentinel/.vercel-deploy-no-crons",
				target: "production",
			});
		});

		it("stops before building when the instance's project does not serve its domain", async () => {
			const s = setup();
			s.deployment.listDomains.mockImplementation(async (project: string) =>
				project === "sentinel-preview" ? [] : ["sentinel.example"]
			);
			const report = await s.run({ app: withInstance, env: everything });
			expect(report.status).toBe("fail");
			expect(report.message).toMatch(/"sentinel-preview" does not serve preview\.example/);
			expect(s.build).not.toHaveBeenCalled();
		});

		it("names both projects on a dry run and writes nothing", async () => {
			const s = setup({ dryRun: true });
			s.deployment.listDomains.mockImplementation(async (project: string) =>
				project === "sentinel-preview" ? ["preview.example"] : ["sentinel.example"]
			);
			const report = await s.run({ app: withInstance, env: everything });
			expect(report).toMatchObject({ status: "dry-run" });
			expect(report.message).toContain("sentinel (production) + sentinel-preview (preview)");
			expect(s.build).not.toHaveBeenCalled();
		});

		it("fails with the config problem when the instance has no project", async () => {
			const s = setup();
			const broken = app({
				config: configOf({
					deployment: { cardinality: "single", tuple: tuple("vercel", { instances: { preview: {} } }) },
				}),
			});
			const report = await s.run({ app: broken, env: everything });
			expect(report.status).toBe("fail");
			expect(report.message).toMatch(/instances\.preview/);
			expect(s.build).not.toHaveBeenCalled();
		});
	});

	it("stops before building when the project does not serve the app's domain", async () => {
		const s = setup({ domains: ["other.example"] });
		const report = await s.run();
		expect(report.status).toBe("fail");
		expect(report.message).toMatch(/does not serve sentinel\.example/);
		expect(s.build).not.toHaveBeenCalled();
		expect(s.deployFiles).not.toHaveBeenCalled();
	});

	it("deploys when the domain could not be checked, saying so", async () => {
		const s = setup();
		const noDomain = app({ config: configOf({ deployment: { cardinality: "single", tuple: tuple("vercel") } }) });
		expect((await s.run({ app: noDomain })).status).toBe("ok");
		expect(s.print).toHaveBeenCalledWith(expect.stringContaining("was not checked"));
	});

	it("writes nothing on a dry run, after the read-only domain check", async () => {
		const s = setup({ dryRun: true });
		const report = await s.run();
		expect(report.status).toBe("dry-run");
		expect(report.message).toMatch(/would: build and stage apps\/sentinel/);
		expect(s.deployment.listDomains).toHaveBeenCalled();
		expect(s.build).not.toHaveBeenCalled();
		expect(s.stage).not.toHaveBeenCalled();
	});

	it("reports an app with a Worker as deployed by setup notifications, without loading it", async () => {
		const s = setup();
		const comlink = app({
			name: "comlink",
			config: configOf({ workers: { cardinality: "single", tuple: tuple("cloudflare") } }),
		});
		const report = await s.run({ app: comlink });
		expect(report.status).toBe("nothing");
		expect(report.message).toMatch(/setup notifications/);
		expect(s.load).not.toHaveBeenCalled();
	});

	it("reports an app with no config as having nothing to deploy", async () => {
		const s = setup();
		const council = app({ name: "council" });
		delete council.config;
		expect(await s.run({ app: council })).toEqual({
			status: "nothing",
			message: "council: no deployment is configured; nothing to do",
		});
		expect(s.load).not.toHaveBeenCalled();
	});

	it("fails for an app whose config cannot be read", async () => {
		const report = await setup().run({ app: app({ configError: "boom" }) });
		expect(report).toMatchObject({ status: "fail", message: expect.stringContaining("boom") });
	});

	it("fails when the deployment provider did not load", async () => {
		const report = await setup({ hasDeployment: false }).run();
		expect(report.message).toMatch(/did not load/);
	});

	it("fails when the build fails, and does not stage", async () => {
		const s = setup();
		const report = await s.run({ build: () => ({ status: "fail", message: "build broke" }) });
		expect(report.message).toBe("build broke");
		expect(s.stage).not.toHaveBeenCalled();
	});

	it("fails when staging fails or makes no payload", async () => {
		const s = setup();
		const failed = await s.run({ stage: () => ({ status: "fail", message: "no dist" }) });
		expect(failed.message).toBe("stage: no dist");
		const empty = await s.run({ stage: () => ({ status: "ok" }) });
		expect(empty.message).toBe("stage: no payload was made");
		expect(s.deployFiles).not.toHaveBeenCalled();
	});

	it("fails on a failed deployment and does not go on to the preview", async () => {
		const s = setup();
		s.deployFiles.mockResolvedValueOnce({ deployment: null, status: "fail", message: "install failed" } as never);
		const report = await s.run({ env: everything });
		expect(report.message).toBe("production: install failed");
		expect(s.deployFiles).toHaveBeenCalledTimes(1);

		s.deployFiles.mockResolvedValueOnce({ deployment: null, status: "fail" } as never);
		expect((await s.run()).message).toBe("production: the deployment failed");
	});

	describe("an app whose deployment source is git", () => {
		const git = (options: Record<string, unknown> = {}) =>
			app({
				name: "api",
				config: configOf({
					deployment: {
						cardinality: "single",
						tuple: tuple("vercel", {
							project: "rando-api",
							source: "git",
							domain: "api.example",
							...options,
						}),
					},
				}),
			});
		const sha = "0123456789abcdef0123456789abcdef01234567";

		it("triggers the commit on production without building or staging, and says where it went", async () => {
			const s = setup({ domains: ["api.example"] });
			const report = await s.run({ app: git(), ref: sha });
			expect(report).toEqual({ status: "ok", message: `api deployed to production from ${sha}` });
			expect(s.deployGit).toHaveBeenCalledTimes(1);
			expect(s.deployGit.mock.calls[0]![0]).toMatchObject({
				projectId: "rando-api",
				branch: sha,
				target: "production",
			});
			expect(s.deployGit.mock.calls[0]![0]).not.toHaveProperty("previewKey");
			expect(s.build).not.toHaveBeenCalled();
			expect(s.stage).not.toHaveBeenCalled();
			expect(s.deployFiles).not.toHaveBeenCalled();
		});

		it("deploys a preview with no target and the preview key", async () => {
			const s = setup({ domains: ["api.example"] });
			await s.run({ app: git(), ref: "main", env: { targets: ["preview"] }, previewKey: "rando-pr-4" });
			expect(s.deployGit.mock.calls[0]![0]).toMatchObject({
				projectId: "rando-api",
				branch: "main",
				previewKey: "rando-pr-4",
			});
			expect(s.deployGit.mock.calls[0]![0]).not.toHaveProperty("target");
		});

		it("hands the pull request's head branch on to the git deploy", async () => {
			const s = setup({ domains: ["api.example"] });
			await s.run({ app: git(), ref: "main", env: { targets: ["preview"] }, previewBranch: "feat/x" });
			expect(s.deployGit).toHaveBeenCalledTimes(1);
		});

		it("points a preview at the pull request's own API only when the request is handed on (#3420)", async () => {
			const s = setup({ domains: ["api.example"] });
			const setBranchEnvVar = vi.fn(async () => {});
			Object.assign(s.deployment, { previewDomain: "<branch-slug>-<app>.rando-id.dev", setBranchEnvVar });
			const ask = { env: "NEXT_PUBLIC_RANDO_API_URL", app: "api" };
			await s.run({ app: git(), ref: "main", env: { targets: ["preview"] }, previewBranch: "feat/x" });
			expect(setBranchEnvVar).not.toHaveBeenCalled();
			await s.run({
				app: git(),
				ref: "main",
				env: { targets: ["preview"] },
				previewBranch: "feat/x",
				previewApi: ask,
			});
			expect(setBranchEnvVar).toHaveBeenCalledWith(
				"rando-api",
				"NEXT_PUBLIC_RANDO_API_URL",
				"https://feat-x-api.rando-id.dev",
				"feat/x"
			);
		});

		it("deploys both targets and reports every failed one", async () => {
			const s = setup({ domains: ["api.example"] });
			s.deployGit.mockResolvedValue({ deployment: null, status: "fail", message: "boom" } as never);
			const report = await s.run({ app: git(), ref: sha, env: everything });
			expect(s.deployGit).toHaveBeenCalledTimes(2);
			expect(report).toEqual({ status: "fail", message: "production: boom; preview: boom" });
			s.deployGit.mockResolvedValue({ deployment: null, status: "fail" } as never);
			expect((await s.run({ app: git(), ref: sha })).message).toBe("production: the deployment failed");
		});

		it("reports a dry run when the provider call was not made", async () => {
			const s = setup({ domains: ["api.example"], dryRun: true });
			s.deployGit.mockResolvedValue({ deployment: null, status: "dry-run" } as never);
			const report = await s.run({ app: git(), ref: sha });
			expect(report).toEqual({ status: "dry-run", message: `would: deploy ${sha} of api to production` });
		});

		it("still checks the project's domain first", async () => {
			const s = setup({ domains: ["other.example"] });
			const report = await s.run({ app: git(), ref: sha });
			expect(report.status).toBe("fail");
			expect(s.deployGit).not.toHaveBeenCalled();
		});

		it("asks for --ref before anything is loaded", async () => {
			const s = setup();
			const report = await s.run({ app: git() });
			expect(report.status).toBe("fail");
			expect(report.message).toMatch(/pass --ref/);
			expect(s.load).not.toHaveBeenCalled();
		});

		it("refuses a source it does not know", async () => {
			const report = await setup().run({ app: git({ source: "ftp" }), ref: sha });
			expect(report.message).toMatch(/"files" or "git", got "ftp"/);
		});

		it("hands --no-cache on to the git deploy only when it is given (#3388)", async () => {
			const s = setup({ domains: ["api.example"] });
			await s.run({ app: git(), ref: sha, noCache: true });
			await s.run({ app: git(), ref: sha });
			expect(s.deployGit.mock.calls[0]![0]).toHaveProperty("noCache", true);
			expect(s.deployGit.mock.calls[1]![0]).not.toHaveProperty("noCache");
		});
	});

	it("refuses --no-cache for an app that builds and uploads its own files, before anything is loaded (#3388)", async () => {
		const s = setup();
		const report = await s.run({ noCache: true });
		expect(report.status).toBe("fail");
		expect(report.message).toMatch(
			/sentinel: --no-cache applies only to an app whose `deployment` option `source` is "git"/
		);
		expect(report.message).toMatch(/built on this machine/);
		expect(s.load).not.toHaveBeenCalled();
		expect(s.deployFiles).not.toHaveBeenCalled();
	});

	it("refuses --ref for an app that builds and uploads its own files, so Sentinel is never deployed from a ref", async () => {
		const s = setup();
		const report = await s.run({ ref: "main" });
		expect(report.status).toBe("fail");
		expect(report.message).toMatch(/--ref applies only to an app whose/);
		expect(s.load).not.toHaveBeenCalled();
		expect(s.deployFiles).not.toHaveBeenCalled();
	});

	it("prints to the console when no print is given", async () => {
		const log = vi.spyOn(console, "log").mockImplementation(() => {});
		await setup({ dryRun: true }).run({ print: undefined });
		expect(log).toHaveBeenCalled();
		log.mockRestore();
	});

	describe("an app that sets the `migrate` option", () => {
		const migrating = (extra: Record<string, unknown> = {}) =>
			app({
				config: configOf({
					deployment: {
						cardinality: "single",
						tuple: tuple("vercel", {
							domain: "sentinel.example",
							migrate: { run: "pnpm db:migrate", env: "DATABASE_URL" },
							...extra,
						}),
					},
				}),
			});
		const ok = () => ({ status: "ok" as const, message: "sentinel: migrated" });

		it("migrates once, before it builds or deploys anything", async () => {
			const s = setup();
			const order: string[] = [];
			const migrate = vi.fn(() => (order.push("migrate"), ok()));
			s.build.mockImplementation((() => (order.push("build"), { status: "built" as const })) as never);
			s.deployFiles.mockImplementation(
				(async () => (order.push("deploy"), { deployment: null, status: "ok" as const })) as never
			);
			const report = await s.run({ app: migrating(), env: everything, migrate });
			expect(report.status).toBe("ok");
			expect(migrate).toHaveBeenCalledTimes(1);
			expect(migrate).toHaveBeenCalledWith(
				expect.objectContaining({ migrate: { run: "pnpm db:migrate", env: "DATABASE_URL" }, dryRun: false })
			);
			expect(order).toEqual(["migrate", "build", "deploy", "deploy"]);
		});

		it("migrates before a git-source deploy as well", async () => {
			const s = setup();
			const migrate = vi.fn(ok);
			const report = await s.run({ app: migrating({ source: "git" }), ref: "abc", migrate });
			expect(report.status).toBe("ok");
			expect(migrate).toHaveBeenCalledTimes(1);
			expect(s.deployGit).toHaveBeenCalledTimes(1);
		});

		it("deploys nothing when the migration fails", async () => {
			const s = setup();
			const migrate = vi.fn(() => ({
				status: "fail" as const,
				message: "sentinel: `pnpm db:migrate` failed (exit 1)",
			}));
			const report = await s.run({ app: migrating(), migrate });
			expect(report).toEqual({ status: "fail", message: "sentinel: `pnpm db:migrate` failed (exit 1)" });
			expect(s.build).not.toHaveBeenCalled();
			expect(s.deployFiles).not.toHaveBeenCalled();
		});

		it("tells the migration it is a dry run, which still deploys nothing", async () => {
			const s = setup({ dryRun: true });
			const migrate = vi.fn(() => ({ status: "dry-run" as const, message: "would: run `pnpm db:migrate`" }));
			const report = await s.run({ app: migrating(), migrate });
			expect(migrate).toHaveBeenCalledWith(expect.objectContaining({ dryRun: true }));
			expect(report.status).toBe("dry-run");
			expect(s.deployFiles).not.toHaveBeenCalled();
		});

		it("carries on when the migration was skipped", async () => {
			const s = setup();
			const migrate = vi.fn(() => ({ status: "skipped" as const, message: "sentinel: --no-migrate" }));
			expect((await s.run({ app: migrating(), migrate })).status).toBe("ok");
			expect(s.deployFiles).toHaveBeenCalledTimes(1);
		});

		it("fails, before the config is loaded, on a `migrate` that is not { run, env }", async () => {
			const s = setup();
			const report = await s.run({ app: migrating({ migrate: "pnpm db:migrate" }), migrate: vi.fn(ok) });
			expect(report.status).toBe("fail");
			expect(report.message).toContain("`migrate` is { run, env }");
			expect(s.load).not.toHaveBeenCalled();
		});

		it("fails rather than deploys when no runner is given for the option", async () => {
			const s = setup();
			const report = await s.run({ app: migrating() });
			expect(report.status).toBe("fail");
			expect(report.message).toContain("no runner");
			expect(s.deployFiles).not.toHaveBeenCalled();
		});

		it("an app with no `migrate` never calls the runner", async () => {
			const s = setup();
			const migrate = vi.fn(ok);
			await s.run({ migrate });
			expect(migrate).not.toHaveBeenCalled();
		});
	});
});
