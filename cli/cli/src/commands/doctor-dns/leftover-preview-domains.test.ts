import { describe, expect, it, vi } from "vitest";

import type { Deployment, Source } from "../../plugin/index.js";
import { leftoverPreviewDomains } from "./leftover-preview-domains.js";

const deployment = (domains: { domain: string; gitBranch: string | null }[], over: object = {}) =>
	({
		providerName: "vercel",
		previewDomain: "<branch-slug>-<app>.rando-id.dev",
		listBranchDomains: vi.fn().mockResolvedValue(domains),
		...over,
	}) as unknown as Deployment;
const source = (branches: string[]) =>
	({ listPullRequests: vi.fn().mockResolvedValue(branches.map((branch) => ({ branch }))) }) as unknown as Source;

describe("leftoverPreviewDomains", () => {
	it("says nothing when the provider has no previewDomain", async () => {
		expect(
			await leftoverPreviewDomains(deployment([], { previewDomain: undefined }), undefined, "p")
		).toBeUndefined();
	});

	it("lists a domain whose branch has no open pull request, and never one outside the pattern", async () => {
		const row = await leftoverPreviewDomains(
			deployment([
				{ domain: "feat-x-api.rando-id.dev", gitBranch: "feat/x" },
				{ domain: "feat-y-api.rando-id.dev", gitBranch: "feat/y" },
				{ domain: "api.rando-id.dev", gitBranch: "main" },
				{ domain: "www.rando-id.dev", gitBranch: null },
			]),
			source(["feat/y"]),
			"p"
		);
		expect(row).toMatchObject({ id: "dns-preview-domains", status: "skip" });
		expect(row?.problems).toEqual(["feat-x-api.rando-id.dev (branch feat/x)"]);
	});

	it("is ok when every domain has an open pull request, or there are none", async () => {
		const d = deployment([{ domain: "feat-x-api.rando-id.dev", gitBranch: "feat/x" }]);
		expect((await leftoverPreviewDomains(d, source(["feat/x"]), "p"))?.status).toBe("ok");
		expect((await leftoverPreviewDomains(deployment([]), undefined, "p"))?.status).toBe("ok");
	});

	it("skips when it cannot tell, and fails on a bad pattern or provider error", async () => {
		const d = deployment([{ domain: "feat-x-api.rando-id.dev", gitBranch: "feat/x" }]);
		expect((await leftoverPreviewDomains(d, undefined, "p"))?.status).toBe("skip");
		expect(
			(await leftoverPreviewDomains(deployment([], { listBranchDomains: undefined }), undefined, "p"))?.status
		).toBe("skip");
		expect((await leftoverPreviewDomains(deployment([], { previewDomain: "bad" }), undefined, "p"))?.status).toBe(
			"fail"
		);
		const boom = deployment([], { listBranchDomains: vi.fn().mockRejectedValue(new Error("403")) });
		expect(await leftoverPreviewDomains(boom, undefined, "p")).toMatchObject({ status: "fail", detail: "403" });
	});
});
