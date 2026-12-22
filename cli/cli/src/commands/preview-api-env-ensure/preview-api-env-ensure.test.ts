import { describe, expect, it, vi } from "vitest";

import type { Deployment } from "../../plugin/index.js";
import { ensurePreviewApiEnv } from "./preview-api-env-ensure.js";

function setup(over: Partial<Deployment> = {}) {
	const setBranchEnvVar = vi.fn().mockResolvedValue(undefined);
	const deployment = {
		providerName: "vercel",
		previewDomain: "<branch-slug>-<app>.rando-id.dev",
		setBranchEnvVar,
		...over,
	} as unknown as Deployment;
	const run = (extra = {}) =>
		ensurePreviewApiEnv({
			deployment,
			project: "web",
			name: "NEXT_PUBLIC_RANDO_API_URL",
			apiApp: "api",
			branch: "feat/x",
			...extra,
		});
	return { setBranchEnvVar, run };
}

describe("ensurePreviewApiEnv", () => {
	it("sets the variable for the branch to the API app's preview host, made like previewDomain makes it", async () => {
		const s = setup();
		const report = await s.run();
		expect(s.setBranchEnvVar).toHaveBeenCalledWith(
			"web",
			"NEXT_PUBLIC_RANDO_API_URL",
			"https://feat-x-api.rando-id.dev",
			"feat/x"
		);
		expect(report).toEqual({
			status: "ok",
			url: "https://feat-x-api.rando-id.dev",
			message: "NEXT_PUBLIC_RANDO_API_URL is https://feat-x-api.rando-id.dev for branch feat/x",
		});
	});

	it("uses the host of the API app, not of the app it is set on", async () => {
		const s = setup();
		await s.run({ project: "admin", apiApp: "api" });
		expect(s.setBranchEnvVar.mock.calls[0]![2]).toBe("https://feat-x-api.rando-id.dev");
	});

	it("needs no API preview to exist: nothing but the pattern and the branch is read", async () => {
		const s = setup({ listBranchDomains: vi.fn().mockRejectedValue(new Error("never asked")) });
		expect((await s.run()).status).toBe("ok");
	});

	it("only says what it would do on a dry run", async () => {
		const s = setup();
		const report = await s.run({ dryRun: true });
		expect(s.setBranchEnvVar).not.toHaveBeenCalled();
		expect(report).toMatchObject({ status: "dry-run", url: "https://feat-x-api.rando-id.dev" });
		expect(report.message).toMatch(/would: set NEXT_PUBLIC_RANDO_API_URL/);
	});

	it("fails, setting nothing, when the pattern has no <app> to tell the API's host from the app's own", async () => {
		const s = setup({ previewDomain: "<branch-slug>.rando-id.dev" } as never);
		const report = await s.run();
		expect(s.setBranchEnvVar).not.toHaveBeenCalled();
		expect(report.status).toBe("fail");
		expect(report.message).toMatch(/has no <app>/);
	});

	it("fails with the pattern's own message when the deployment has no previewDomain", async () => {
		const s = setup({ previewDomain: undefined } as never);
		const report = await s.run();
		expect(report.status).toBe("fail");
		expect(report.message).toMatch(/previewDomain/);
	});

	it("skips, and says why, for a provider with no branch-scoped variables", async () => {
		const s = setup({ setBranchEnvVar: undefined } as never);
		expect(await s.run()).toMatchObject({ status: "skip", message: "vercel has no branch-scoped variables" });
	});

	it("fails, naming the variable, when the provider refuses", async () => {
		const s = setup();
		s.setBranchEnvVar.mockRejectedValue(new Error("403 forbidden"));
		expect(await s.run()).toEqual({ status: "fail", message: "NEXT_PUBLIC_RANDO_API_URL: 403 forbidden" });
	});
});
