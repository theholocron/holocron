import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from "vitest";

const resolveApp = vi.hoisted(() => vi.fn());
const loadConfig = vi.hoisted(() => vi.fn());
const tokenContext = vi.hoisted(() => vi.fn());
const reportError = vi.hoisted(() => vi.fn());
const runAppDeploy = vi.hoisted(() => vi.fn());
vi.mock("../resolve-app/index.js", () => ({ resolveApp }));
vi.mock("../../config/index.js", () => ({ loadConfig }));
vi.mock("../token-context/index.js", () => ({ tokenContext }));
vi.mock("../app-deploy/index.js", () => ({ runAppDeploy }));
const runMigrate = vi.hoisted(() => vi.fn());
vi.mock("../app-migrate/index.js", () => ({ runMigrate, spawnMigrate: "spawn" }));
vi.mock("../apply-resolved-config/index.js", () => ({ applyResolvedConfig: vi.fn() }));
vi.mock("../resolve-org/index.js", () => ({ resolveOrg: (_a: unknown, c: { org?: string }) => c.org }));
vi.mock("../../observability/logger/index.js", () => ({ reportError }));
vi.mock("../../plugin/index.js", () => ({ PluginLoader: class {} }));

import type { GlobalArgs } from "../global-args/index.js";
import type { DeployArgs } from "./deploy.args.js";
import { deployApp } from "./deploy-app.js";

const sentinel = { name: "sentinel", path: "apps/sentinel", dir: "/r/apps/sentinel" };
const argv = (over: Record<string, unknown> = {}) =>
	({ cwd: "/r", dryRun: false, token: [], ...over }) as unknown as GlobalArgs & DeployArgs;

// The summary of a run of several apps goes to the console.
let log: MockInstance<typeof console.log>;

beforeEach(() => {
	vi.clearAllMocks();
	log = vi.spyOn(console, "log").mockImplementation(() => {});
	resolveApp.mockResolvedValue({ repoRoot: "/r", app: sentinel, names: ["council", "sentinel"] });
	loadConfig.mockResolvedValue({ resolved: { org: "acme" } });
	tokenContext.mockReturnValue({ cliToken: "t" });
	runAppDeploy.mockResolvedValue({ status: "ok", message: "" });
});
afterEach(() => {
	log.mockRestore();
	process.exitCode = undefined;
});

describe("deployApp", () => {
	it("deploys the app the branch positional names, from its own folder", async () => {
		expect(await deployApp(argv({ branch: "sentinel", env: "prod" }))).toBe(true);
		expect(resolveApp).toHaveBeenCalledWith("sentinel", "/r");
		const input = runAppDeploy.mock.calls[0]![0];
		expect(input).toMatchObject({ app: sentinel, env: { targets: ["production"] } });
		const loaded = await input.load();
		expect(loadConfig).toHaveBeenCalledWith("/r/apps/sentinel");
		expect(loaded.context).toMatchObject({
			repoRoot: "/r/apps/sentinel",
			dryRun: false,
			cliToken: "t",
			org: "acme",
		});
		expect(process.exitCode).toBeUndefined();
	});

	describe("several apps in one run", () => {
		const apps: Record<string, object> = {
			api: { name: "api", path: "apps/api", dir: "/r/apps/api" },
			web: { name: "web", path: "apps/web", dir: "/r/apps/web" },
		};
		beforeEach(() => {
			resolveApp.mockImplementation(async (name: string) => ({
				repoRoot: "/r",
				names: ["api", "web"],
				...(apps[name] ? { app: apps[name] } : {}),
			}));
		});

		it("deploys each named app with the same ref, in order", async () => {
			await deployApp(argv({ branch: "api", more: ["web"], env: "production", ref: "abc" }));
			expect(runAppDeploy).toHaveBeenCalledTimes(2);
			expect(runAppDeploy.mock.calls.map((c) => c[0].app.name)).toEqual(["api", "web"]);
			expect(runAppDeploy.mock.calls[1]![0]).toMatchObject({ ref: "abc", env: { targets: ["production"] } });
			expect(process.exitCode).toBeUndefined();
		});

		it("looks every name up first, so a misspelt one deploys nothing", async () => {
			expect(await deployApp(argv({ branch: "api", more: ["nope"], env: "production", ref: "abc" }))).toBe(true);
			expect(runAppDeploy).not.toHaveBeenCalled();
			expect(reportError).toHaveBeenCalledWith(expect.stringContaining('no app named "nope"'));
			expect(process.exitCode).toBe(1);
		});

		it("deploys the rest when one fails, and exits 1", async () => {
			runAppDeploy.mockResolvedValueOnce({ status: "fail", message: "x" });
			await deployApp(argv({ branch: "api", more: ["web"], env: "production", ref: "abc" }));
			expect(runAppDeploy).toHaveBeenCalledTimes(2);
			expect(process.exitCode).toBe(1);
		});

		describe("the summary of the run (#3388)", () => {
			const printed = () => log.mock.calls.map((call) => String(call[0])).join("\n");

			it("says what became of each app, and that production is on mixed releases when one failed", async () => {
				runAppDeploy
					.mockResolvedValueOnce({ status: "ok", message: "" })
					.mockResolvedValueOnce({ status: "fail", message: "x" });
				await deployApp(argv({ branch: "api", more: ["web"], env: "production", ref: "abc" }));
				expect(printed()).toContain("api: deployed");
				expect(printed()).toContain("web: failed");
				expect(printed()).toContain(
					"production is now on mixed releases. On the new commit: api. Not on it: web."
				);
				expect(process.exitCode).toBe(1);
			});

			it("adds no mixed-releases line when every app deployed", async () => {
				await deployApp(argv({ branch: "api", more: ["web"], env: "production", ref: "abc" }));
				expect(printed()).toContain("web: deployed");
				expect(printed()).not.toContain("mixed releases");
				expect(process.exitCode).toBeUndefined();
			});

			it("names an app the run never reached when an error ends it, and still lets the error out", async () => {
				runAppDeploy.mockRejectedValueOnce(new Error("config cannot be loaded"));
				await expect(
					deployApp(argv({ branch: "api", more: ["web"], env: "production", ref: "abc" }))
				).rejects.toThrow("config cannot be loaded");
				expect(runAppDeploy).toHaveBeenCalledTimes(1);
				expect(printed()).toContain("api: not reached");
				expect(printed()).toContain("web: not reached");
			});

			it("prints no summary for a single app", async () => {
				await deployApp(argv({ branch: "api", env: "production", ref: "abc" }));
				expect(log).not.toHaveBeenCalled();
			});
		});

		it("asks for a build without the provider's cache only with --no-cache (#3388)", async () => {
			await deployApp(argv({ branch: "api", env: "production", ref: "abc", cache: false }));
			await deployApp(argv({ branch: "api", env: "production", ref: "abc", cache: true }));
			await deployApp(argv({ branch: "api", env: "production", ref: "abc" }));
			expect(runAppDeploy.mock.calls[0]![0]).toHaveProperty("noCache", true);
			expect(runAppDeploy.mock.calls[1]![0]).not.toHaveProperty("noCache");
			expect(runAppDeploy.mock.calls[2]![0]).not.toHaveProperty("noCache");
		});

		it("hands the ref, the preview key and both deploy seams to each app", async () => {
			vi.stubEnv("HOLOCRON_PREVIEW_KEY", "r-pr-1");
			try {
				await deployApp(argv({ branch: "api", env: "preview", ref: "abc" }));
			} finally {
				vi.unstubAllEnvs();
			}
			const input = runAppDeploy.mock.calls[0]![0];
			expect(input).toMatchObject({ ref: "abc", previewKey: "r-pr-1" });
			expect(typeof input.deployGit).toBe("function");
			await deployApp(argv({ branch: "api", env: "preview" }));
			expect(runAppDeploy.mock.calls[1]![0]).not.toHaveProperty("ref");
			expect(runAppDeploy.mock.calls[1]![0]).not.toHaveProperty("previewKey");
		});
	});

	it("hands the pull request's head branch to each app from HOLOCRON_PREVIEW_BRANCH", async () => {
		vi.stubEnv("HOLOCRON_PREVIEW_BRANCH", "feat/x");
		try {
			await deployApp(argv({ branch: "api", env: "preview", ref: "abc" }));
		} finally {
			vi.unstubAllEnvs();
		}
		expect(runAppDeploy.mock.calls[0]![0]).toMatchObject({ previewBranch: "feat/x" });
	});

	it("hands the API address variable and the API app on from the environment (#3420)", async () => {
		vi.stubEnv("HOLOCRON_PREVIEW_API_ENV", "NEXT_PUBLIC_RANDO_API_URL");
		vi.stubEnv("HOLOCRON_PREVIEW_API_APP", "api");
		try {
			await deployApp(argv({ branch: "web", env: "preview", ref: "abc" }));
			// With the label off the workflow leaves the app out, which asks for the variable to be removed.
			vi.stubEnv("HOLOCRON_PREVIEW_API_APP", "");
			await deployApp(argv({ branch: "web", env: "preview", ref: "abc" }));
		} finally {
			vi.unstubAllEnvs();
		}
		expect(runAppDeploy.mock.calls[0]![0].previewApi).toEqual({ env: "NEXT_PUBLIC_RANDO_API_URL", app: "api" });
		expect(runAppDeploy.mock.calls[1]![0].previewApi).toEqual({ env: "NEXT_PUBLIC_RANDO_API_URL" });
	});

	it("passes no API address when the environment names no variable", async () => {
		await deployApp(argv({ branch: "web", env: "preview", ref: "abc" }));
		expect(runAppDeploy.mock.calls[0]![0]).not.toHaveProperty("previewApi");
	});

	it("finds the app from the working folder when no name is given", async () => {
		await deployApp(argv({ env: ["production", "preview"] }));
		expect(resolveApp).toHaveBeenCalledWith(undefined, "/r");
		expect(runAppDeploy.mock.calls[0]![0].env.targets).toEqual(["production", "preview"]);
	});

	it("does not handle a value that is no app when --env is not given", async () => {
		resolveApp.mockResolvedValue({ repoRoot: "/r", names: ["sentinel"] });
		expect(await deployApp(argv({ branch: "main" }))).toBe(false);
		expect(runAppDeploy).not.toHaveBeenCalled();
		expect(reportError).not.toHaveBeenCalled();
	});

	it("names the apps there are when --env names none", async () => {
		resolveApp.mockResolvedValue({ repoRoot: "/r", names: ["council", "sentinel"] });
		expect(await deployApp(argv({ branch: "nope", env: "prod" }))).toBe(true);
		expect(reportError).toHaveBeenCalledWith(
			'deploy: no app named "nope" in this workspace (apps: council, sentinel)'
		);
		expect(process.exitCode).toBe(1);
	});

	it("asks for a name when run outside an app, and says when there are no apps", async () => {
		resolveApp.mockResolvedValue({ repoRoot: "/r", names: [] });
		await deployApp(argv({ env: "prod" }));
		expect(reportError).toHaveBeenCalledWith("deploy: name an app, or run it from inside one (apps: none found)");
	});

	it("refuses an --env that is not an environment of an app", async () => {
		expect(await deployApp(argv({ branch: "sentinel", env: "dev" }))).toBe(true);
		expect(reportError).toHaveBeenCalledWith(expect.stringContaining("--env dev is not an environment"));
		expect(process.exitCode).toBe(1);
		expect(runAppDeploy).not.toHaveBeenCalled();
	});

	it("asks for --env when only an app's name was given", async () => {
		await deployApp(argv({ branch: "sentinel" }));
		expect(reportError).toHaveBeenCalledWith(expect.stringContaining("pass --env production or --env preview"));
	});

	it("stops when --token cannot be parsed", async () => {
		tokenContext.mockReturnValue(null);
		expect(await deployApp(argv({ branch: "sentinel", env: "prod" }))).toBe(true);
		expect(runAppDeploy).not.toHaveBeenCalled();
	});

	it("exits 1 when the deploy failed", async () => {
		runAppDeploy.mockResolvedValue({ status: "fail", message: "x" });
		await deployApp(argv({ branch: "sentinel", env: "prod" }));
		expect(process.exitCode).toBe(1);
	});

	describe("an app's `migrate` option", () => {
		const request = { migrate: { run: "pnpm db:migrate", env: "DATABASE_URL" }, dryRun: false, print: vi.fn() };
		const call = async (over: Record<string, unknown> = {}) => {
			await deployApp(argv({ branch: "sentinel", env: "production", ...over }));
			return runAppDeploy.mock.calls[0]![0].migrate(request);
		};
		afterEach(() => {
			delete process.env.DATABASE_URL;
			delete process.env.HOLOCRON_MIGRATE_VALUE;
		});

		it("is handed to runAppDeploy, bound to the workspace root and the real runner", async () => {
			runMigrate.mockReturnValue({ status: "ok", message: "" });
			process.env.DATABASE_URL = "postgres://x";
			await call({ migrate: true });
			expect(runMigrate).toHaveBeenCalledWith(
				expect.objectContaining({
					appName: "sentinel",
					migrate: request.migrate,
					repoRoot: "/r",
					skip: false,
					dryRun: false,
					value: "postgres://x",
					spawn: "spawn",
					inherit: process.env,
				})
			);
		});

		it("takes the value from the carrier variable when the named one is not set", async () => {
			process.env.HOLOCRON_MIGRATE_VALUE = "from-the-workflow";
			await call();
			expect(runMigrate.mock.calls[0]![0]).toMatchObject({ value: "from-the-workflow" });
		});

		it("prefers the variable the app names over the carrier", async () => {
			process.env.DATABASE_URL = "named";
			process.env.HOLOCRON_MIGRATE_VALUE = "carrier";
			await call();
			expect(runMigrate.mock.calls[0]![0]).toMatchObject({ value: "named" });
		});

		it("is skipped by --no-migrate", async () => {
			await call({ migrate: false });
			expect(runMigrate.mock.calls[0]![0]).toMatchObject({ skip: true });
		});
	});
});
