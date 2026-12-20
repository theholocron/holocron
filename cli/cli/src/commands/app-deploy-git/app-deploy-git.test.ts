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
});
