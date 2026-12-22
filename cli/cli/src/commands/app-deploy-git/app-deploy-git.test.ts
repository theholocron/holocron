import { describe, expect, it, vi } from "vitest";

import { runAppDeployGit } from "./app-deploy-git.js";
import type { RunAppDeployGitInput } from "./app-deploy-git.type.js";

const sha = "0123456789abcdef0123456789abcdef01234567";
const loaderOf = (branchDomains?: { domain: string; gitBranch: string }[]) =>
	({
		loaded: {},
		context: {},
		loader: { get: () => ({ branchDomains }) },
	}) as unknown as RunAppDeployGitInput["loaded"];
const loaded = loaderOf();
const production = { target: "production" as const, instance: { project: "api", production: true, omitCrons: false } };
const preview = { target: "preview" as const, instance: { project: "api", production: false, omitCrons: false } };

function setup(...results: object[]) {
	const deploy = vi.fn();
	for (const result of results) deploy.mockResolvedValueOnce(result);
	const print = vi.fn();
	const run = (over: Partial<RunAppDeployGitInput> = {}) =>
		runAppDeployGit({
			appName: "api",
			instances: [production],
			ref: sha,
			loaded,
			print,
			deploy: deploy as never,
			...over,
		});
	return { deploy, print, run };
}

describe("runAppDeployGit", () => {
	it("deploys the ref to a named target with the app's loader and no preview tag", async () => {
		const s = setup({ status: "ok" });
		expect(await s.run({ previewKey: "ignored" })).toEqual({
			status: "ok",
			message: `api deployed to production from ${sha}`,
		});
		expect(s.deploy).toHaveBeenCalledWith(
			expect.objectContaining({ projectId: "api", branch: sha, target: "production", loader: loaded.loader })
		);
	});

	it("leaves the target off for a preview, and hands the key on", async () => {
		const s = setup({ status: "ok" });
		await s.run({ instances: [preview], previewKey: "rando-pr-1" });
		const call = s.deploy.mock.calls[0]![0];
		expect(call).not.toHaveProperty("target");
		expect(call.previewKey).toBe("rando-pr-1");
	});

	it("labels a preview of a commit with the branch of the app's branch domain (#3378)", async () => {
		const s = setup({ status: "ok" }, { status: "ok" }, { status: "ok" });
		const hosts = loaderOf([{ domain: "api.preview.example.dev", gitBranch: "preview" }]);
		await s.run({ instances: [preview], loaded: hosts });
		expect(s.deploy.mock.calls[0]![0].gitBranch).toBe("preview");
		// A production deploy and a tagged pull request preview keep the ref as the branch.
		await s.run({ instances: [production], loaded: hosts });
		expect(s.deploy.mock.calls[1]![0]).not.toHaveProperty("gitBranch");
		await s.run({ instances: [preview], previewKey: "rando-pr-1", loaded: hosts });
		expect(s.deploy.mock.calls[2]![0]).not.toHaveProperty("gitBranch");
	});

	it("keeps going after a failed target and names each failure", async () => {
		const s = setup({ status: "fail", message: "boom" }, { status: "fail" });
		const report = await s.run({ instances: [production, preview] });
		expect(s.deploy).toHaveBeenCalledTimes(2);
		expect(report).toEqual({ status: "fail", message: "production: boom; preview: the deployment failed" });
		expect(s.print).toHaveBeenCalledWith(expect.stringContaining("api: production: boom"));
	});

	it("is a dry run only when every target was", async () => {
		const both = setup({ status: "dry-run" }, { status: "dry-run" });
		expect((await both.run({ instances: [production, preview] })).status).toBe("dry-run");
		const mixed = setup({ status: "dry-run" }, { status: "ok" });
		expect((await mixed.run({ instances: [production, preview] })).status).toBe("ok");
	});

	it("passes a logger on when it has one", async () => {
		const s = setup({ status: "ok" });
		const logger = {} as never;
		await s.run({ logger });
		expect(s.deploy.mock.calls[0]![0].logger).toBe(logger);
	});

	it("hands noCache to the deployment only when it is asked for (#3388)", async () => {
		const s = setup({ status: "ok" }, { status: "ok" });
		await s.run({ noCache: true });
		await s.run();
		expect(s.deploy.mock.calls[0]![0].noCache).toBe(true);
		expect(s.deploy.mock.calls[1]![0]).not.toHaveProperty("noCache");
	});

	describe("a custom domain held back by a failed deployment check (#3388)", () => {
		const ready = { id: "dpl_new", url: "api.vercel.app", branch: null, status: "ready" as const };
		const heldRecord = {
			...ready,
			checks: [{ name: "deployment-alias", state: "failed" }],
			inspectUrl: "https://vercel.com/acme/api/new",
		};
		const withAliases = (
			served: Record<string, string | null>,
			extra: Record<string, unknown> = {}
		): RunAppDeployGitInput["loaded"] =>
			({
				loaded: {},
				context: {},
				loader: {
					get: () => ({
						providerName: "vercel",
						domainDeployment: async (host: string) => served[host] ?? null,
						getDeployment: async () => heldRecord,
						...extra,
					}),
				},
			}) as unknown as RunAppDeployGitInput["loaded"];
		const withDomain = {
			target: "production" as const,
			instance: { ...production.instance, domain: "api.example.com" },
		};
		const wait = { attempts: 1 };

		it("fails the run for a production deploy whose domain still serves another deployment", async () => {
			const s = setup({ status: "ok", deployment: ready });
			const report = await s.run({
				instances: [withDomain],
				loaded: withAliases({ "api.example.com": "dpl_old" }),
				domainWait: wait,
			});
			expect(report.status).toBe("fail");
			expect(report.message).toContain(
				"production: domain api.example.com was not assigned to deployment dpl_new (it still serves dpl_old)"
			);
			expect(report.message).toContain("failed checks: deployment-alias (failed)");
			expect(report.message).toContain("https://vercel.com/acme/api/new");
			expect(s.print).toHaveBeenCalledWith(expect.stringContaining("api: production: domain api.example.com"));
		});

		it("passes, and says the domain serves the deployment, when it moved", async () => {
			const s = setup({ status: "ok", deployment: ready });
			const report = await s.run({
				instances: [withDomain],
				loaded: withAliases({ "api.example.com": "dpl_new" }),
				domainWait: wait,
			});
			expect(report.status).toBe("ok");
			expect(s.print).toHaveBeenCalledWith(expect.stringContaining("api.example.com serves dpl_new"));
		});

		it("reads no domain for an app that declares none, a dry run or a deploy that failed", async () => {
			const read = vi.fn();
			const reads = withAliases({}, { domainDeployment: read });
			const s = setup(
				{ status: "ok", deployment: ready },
				{ status: "dry-run", deployment: null },
				{ status: "fail", message: "boom", deployment: null },
				{ status: "ok" }
			);
			await s.run({ instances: [production], loaded: reads });
			await s.run({ instances: [withDomain], loaded: reads });
			await s.run({ instances: [withDomain], loaded: reads });
			await s.run({ instances: [withDomain], loaded: reads });
			expect(read).not.toHaveBeenCalled();
		});

		it("never reads the production domain for a preview, and only warns about the branch domain of the label", async () => {
			const s = setup({ status: "ok", deployment: ready }, { status: "ok", deployment: ready });
			const branchDomains = [{ domain: "api.preview.example.dev", gitBranch: "preview" }];
			const loaded = withAliases(
				{ "api.example.com": "dpl_old", "api.preview.example.dev": "dpl_old" },
				{ branchDomains }
			);
			const previewWithDomain = {
				target: "preview" as const,
				instance: { ...preview.instance, domain: "api.example.com" },
			};
			const labelled = await s.run({ instances: [previewWithDomain], loaded, domainWait: wait });
			expect(labelled.status).toBe("ok");
			expect(s.print).toHaveBeenCalledWith(
				expect.stringContaining("domain api.preview.example.dev was not assigned")
			);
			expect(s.print).not.toHaveBeenCalledWith(expect.stringContaining("api.example.com"));
			// Tagged for a pull request, the preview is not labelled with the branch, so its branch domain is left alone.
			s.print.mockClear();
			const tagged = await s.run({
				instances: [previewWithDomain],
				loaded,
				previewKey: "r-pr-1",
				domainWait: wait,
			});
			expect(tagged.status).toBe("ok");
			expect(s.print).not.toHaveBeenCalled();
		});
	});

	describe("a preview domain per pull request", () => {
		const ensure = vi.fn();
		const upsert = vi.fn();
		const perBranch = () => {
			ensure.mockReset().mockResolvedValue({
				zone: "rando-id.dev",
				record: { type: "CNAME", name: "feat-x-api.rando-id.dev", content: "c" },
			});
			upsert.mockReset().mockResolvedValue({});
			return {
				loaded: {},
				context: {},
				loader: {
					has: (key: string) => key === "dns",
					get: (key: string) =>
						key === "dns"
							? { upsertRecord: upsert }
							: {
									providerName: "vercel",
									previewDomain: "<branch-slug>-<app>.rando-id.dev",
									ensureCustomDomain: ensure,
								},
				},
			} as unknown as RunAppDeployGitInput["loaded"];
		};

		it("attaches the host and the record, then deploys labelled with the branch", async () => {
			const s = setup({ status: "ok" });
			await s.run({ instances: [preview], loaded: perBranch(), previewKey: "r-pr-1", previewBranch: "feat/x" });
			expect(ensure).toHaveBeenCalledWith("api", "feat-x-api.rando-id.dev", { gitBranch: "feat/x" });
			expect(upsert).toHaveBeenCalledWith("rando-id.dev", expect.objectContaining({ proxied: false }));
			expect(s.deploy.mock.calls[0]![0].gitBranch).toBe("feat/x");
		});

		it("makes the host with no record when there is no dns provider", async () => {
			const s = setup({ status: "ok" });
			const withoutDns = perBranch();
			(withoutDns.loader as unknown as { has: () => boolean }).has = () => false;
			const report = await s.run({ instances: [preview], loaded: withoutDns, previewBranch: "feat/x" });
			expect(upsert).not.toHaveBeenCalled();
			expect(report.status).not.toBe("fail");
		});

		it("does nothing for production or with no branch", async () => {
			const s = setup({ status: "ok" }, { status: "ok" });
			await s.run({ instances: [production], loaded: perBranch(), previewBranch: "feat/x" });
			await s.run({ instances: [preview], loaded: perBranch() });
			expect(ensure).not.toHaveBeenCalled();
		});

		it("warns and carries on when the domain is skipped for want of a dns token", async () => {
			const s = setup({ status: "ok" });
			const loaded = perBranch();
			const err = Object.assign(new Error("no Cloudflare API token found"), { name: "AuthError" });
			upsert.mockRejectedValue(err);
			const report = await s.run({ instances: [preview], loaded, previewBranch: "feat/x" });
			expect(s.deploy).toHaveBeenCalledTimes(1);
			expect(report.status).toBe("ok");
			expect(s.print.mock.calls.flat().join("\n")).toContain("HOLOCRON_CLOUDFLARE_TOKEN");
		});

		it("fails the run but still deploys when the domain cannot be made", async () => {
			const s = setup({ status: "ok" });
			const loaded = perBranch();
			ensure.mockRejectedValue(new Error("400 no such branch"));
			const report = await s.run({ instances: [preview], loaded, previewBranch: "feat/x" });
			expect(s.deploy).toHaveBeenCalledTimes(1);
			expect(report.status).toBe("fail");
			expect(report.message).toMatch(/preview domain: 400 no such branch/);
		});
	});

	describe("a preview that calls the pull request's own API preview (#3420)", () => {
		const setEnv = vi.fn();
		const removeEnv = vi.fn();
		const order: string[] = [];
		const web = (over: Record<string, unknown> = {}) => {
			order.length = 0;
			setEnv.mockReset().mockImplementation(async () => void order.push("set"));
			removeEnv.mockReset().mockImplementation(async () => {
				order.push("remove");
				return true;
			});
			return {
				loaded: {},
				context: {},
				loader: {
					has: () => false,
					get: () => ({
						providerName: "vercel",
						previewDomain: "<branch-slug>-<app>.rando-id.dev",
						ensureCustomDomain: vi.fn().mockResolvedValue(undefined),
						setBranchEnvVar: setEnv,
						removeBranchEnvVar: removeEnv,
						...over,
					}),
				},
			} as unknown as RunAppDeployGitInput["loaded"];
		};
		const run = async (input: Partial<RunAppDeployGitInput>) => {
			const s = setup();
			s.deploy.mockImplementation(async () => {
				order.push("deploy");
				return { status: "ok" };
			});
			const report = await s.run({ instances: [preview], previewBranch: "feat/x", ...input });
			return { ...s, report };
		};

		it("sets the branch's variable to the API app's host before the build starts", async () => {
			const s = await run({
				loaded: web(),
				appName: "web",
				previewApi: { env: "NEXT_PUBLIC_RANDO_API_URL", app: "api" },
			});
			expect(setEnv).toHaveBeenCalledWith(
				"api",
				"NEXT_PUBLIC_RANDO_API_URL",
				"https://feat-x-api.rando-id.dev",
				"feat/x"
			);
			expect(order).toEqual(["set", "deploy"]);
			expect(s.report.status).toBe("ok");
		});

		it("removes the branch's variable instead while the API label is off", async () => {
			const s = await run({ loaded: web(), previewApi: { env: "NEXT_PUBLIC_RANDO_API_URL" } });
			expect(removeEnv).toHaveBeenCalledWith("api", "NEXT_PUBLIC_RANDO_API_URL", "feat/x");
			expect(setEnv).not.toHaveBeenCalled();
			expect(order).toEqual(["remove", "deploy"]);
			expect(s.report.status).toBe("ok");
		});

		it("touches nothing for production, for a preview of no branch, or when it was not asked", async () => {
			const api = { env: "NEXT_PUBLIC_RANDO_API_URL", app: "api" };
			await run({ loaded: web(), instances: [production], previewApi: api });
			await run({ loaded: web(), previewBranch: undefined, previewApi: api });
			await run({ loaded: web() });
			expect(setEnv).not.toHaveBeenCalled();
			expect(removeEnv).not.toHaveBeenCalled();
		});

		it("fails the run, naming the variable, but still deploys, when it cannot be set", async () => {
			const loaded = web();
			setEnv.mockRejectedValue(new Error("403 forbidden"));
			const s = setup({ status: "ok" });
			const report = await s.run({
				instances: [preview],
				loaded,
				previewBranch: "feat/x",
				previewApi: { env: "NEXT_PUBLIC_RANDO_API_URL", app: "api" },
			});
			expect(s.deploy).toHaveBeenCalledTimes(1);
			expect(report.status).toBe("fail");
			expect(report.message).toMatch(/preview API address: NEXT_PUBLIC_RANDO_API_URL: 403 forbidden/);
		});

		it("warns and carries on when the provider has no branch-scoped variables", async () => {
			const s = await run({
				loaded: web({ setBranchEnvVar: undefined }),
				previewApi: { env: "NEXT_PUBLIC_RANDO_API_URL", app: "api" },
			});
			expect(s.report.status).toBe("ok");
			expect(s.print.mock.calls.flat().join("\n")).toContain("no branch-scoped variables");
		});
	});
});
