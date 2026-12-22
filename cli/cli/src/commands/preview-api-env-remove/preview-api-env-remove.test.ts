import { describe, expect, it, vi } from "vitest";

import type { Deployment } from "../../plugin/index.js";
import { removePreviewApiEnv } from "./preview-api-env-remove.js";

function setup(over: Partial<Deployment> = {}) {
	const removeBranchEnvVar = vi.fn().mockResolvedValue(true);
	const deployment = { providerName: "vercel", removeBranchEnvVar, ...over } as unknown as Deployment;
	const run = (extra = {}) =>
		removePreviewApiEnv({
			deployment,
			project: "web",
			name: "NEXT_PUBLIC_RANDO_API_URL",
			branch: "feat/x",
			...extra,
		});
	return { removeBranchEnvVar, run };
}

describe("removePreviewApiEnv", () => {
	it("removes the variable scoped to the branch", async () => {
		const s = setup();
		const report = await s.run();
		expect(s.removeBranchEnvVar).toHaveBeenCalledWith("web", "NEXT_PUBLIC_RANDO_API_URL", "feat/x");
		expect(report).toEqual({ status: "ok", message: "NEXT_PUBLIC_RANDO_API_URL removed for branch feat/x" });
	});

	it("is a success when the branch had none, so a second run changes nothing", async () => {
		const s = setup();
		s.removeBranchEnvVar.mockResolvedValue(false);
		expect(await s.run()).toMatchObject({ status: "ok", message: expect.stringContaining("no value of its own") });
	});

	it("only says what it would do on a dry run", async () => {
		const s = setup();
		const report = await s.run({ dryRun: true });
		expect(s.removeBranchEnvVar).not.toHaveBeenCalled();
		expect(report.status).toBe("dry-run");
	});

	it("skips for a provider with no branch-scoped variables", async () => {
		const s = setup({ removeBranchEnvVar: undefined } as never);
		expect((await s.run()).status).toBe("skip");
	});

	it("fails, naming the variable, when the provider refuses", async () => {
		const s = setup();
		s.removeBranchEnvVar.mockRejectedValue(new Error("403 forbidden"));
		expect(await s.run()).toEqual({ status: "fail", message: "NEXT_PUBLIC_RANDO_API_URL: 403 forbidden" });
	});
});
