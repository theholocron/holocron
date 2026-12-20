import { describe, expect, it, vi } from "vitest";

const mismatch = vi.hoisted(() => ({ on: false }));
vi.mock("../matches-preview-domain/index.js", async (importActual) => {
	const actual = await importActual<typeof import("../matches-preview-domain/index.js")>();
	return {
		...actual,
		matchesPreviewDomain: (...args: Parameters<typeof actual.matchesPreviewDomain>) =>
			!mismatch.on && actual.matchesPreviewDomain(...args),
	};
});

import type { Deployment, Dns } from "../../plugin/index.js";
import { ensurePreviewDomain } from "./preview-domain-ensure.js";

class AuthError extends Error {
	override name = "AuthError";
}

function setup(over: Partial<Deployment> = {}, withDns = true) {
	const ensureCustomDomain = vi.fn().mockResolvedValue({
		zone: "rando-id.dev",
		record: { type: "CNAME", name: "feat-x-api.rando-id.dev", content: "cname.vercel-dns.com" },
	});
	const upsertRecord = vi.fn().mockResolvedValue({});
	const deployment = {
		providerName: "vercel",
		previewDomain: "<branch-slug>-<app>.rando-id.dev",
		ensureCustomDomain,
		...over,
	} as unknown as Deployment;
	const dns = (withDns ? { upsertRecord } : undefined) as unknown as Dns | undefined;
	const run = (extra = {}) =>
		ensurePreviewDomain({
			deployment,
			...(dns ? { dns } : {}),
			project: "p",
			app: "api",
			branch: "feat/x",
			...extra,
		});
	return { ensureCustomDomain, upsertRecord, run };
}

describe("ensurePreviewDomain", () => {
	it("attaches the host to the branch and makes a DNS-only record", async () => {
		const s = setup();
		const report = await s.run();
		expect(s.ensureCustomDomain).toHaveBeenCalledWith("p", "feat-x-api.rando-id.dev", { gitBranch: "feat/x" });
		expect(s.upsertRecord).toHaveBeenCalledWith(
			"rando-id.dev",
			expect.objectContaining({ type: "CNAME", proxied: false })
		);
		expect(report).toMatchObject({ status: "ok", hostname: "feat-x-api.rando-id.dev" });
	});

	it("makes no record when the provider asks for none", async () => {
		const s = setup();
		s.ensureCustomDomain.mockResolvedValue(null);
		expect((await s.run()).status).toBe("ok");
		expect(s.upsertRecord).not.toHaveBeenCalled();
	});

	it("says so when there is no dns provider", async () => {
		const s = setup({}, false);
		expect((await s.run()).message).toMatch(/no dns provider/);
	});

	it("writes nothing on a dry run", async () => {
		const s = setup();
		expect((await s.run({ dryRun: true })).status).toBe("dry-run");
		expect(s.ensureCustomDomain).not.toHaveBeenCalled();
	});

	it("skips a provider that cannot attach a domain", async () => {
		const s = setup({ ensureCustomDomain: undefined });
		expect((await s.run()).status).toBe("skip");
	});

	it("reports a bad pattern and a provider failure as fail, never a throw", async () => {
		expect((await setup({ previewDomain: "nope" }).run()).status).toBe("fail");
		const s = setup();
		s.ensureCustomDomain.mockRejectedValue(new Error("400 bad branch"));
		expect(await s.run()).toMatchObject({ status: "fail", message: expect.stringContaining("400 bad branch") });
	});

	it("fails, touching nothing, when the host is not one the pattern makes", async () => {
		mismatch.on = true;
		try {
			const s = setup();
			const report = await s.run();
			expect(report).toMatchObject({
				status: "fail",
				message: expect.stringContaining("is not a host the pattern"),
			});
		} finally {
			mismatch.on = false;
		}
	});

	it("skips, naming the token, when the dns provider has none", async () => {
		const s = setup();
		s.upsertRecord.mockRejectedValue(new AuthError("no Cloudflare API token found"));
		expect(await s.run()).toMatchObject({
			status: "skip",
			hostname: "feat-x-api.rando-id.dev",
			message: expect.stringContaining("HOLOCRON_CLOUDFLARE_TOKEN"),
		});
	});
});
