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

import type { Deployment, Dns, DnsRecord } from "../../plugin/index.js";
import { removePreviewDomain } from "./preview-domain-remove.js";

const HOST = "feat-x-api.rando-id.dev";

class AuthError extends Error {
	override name = "AuthError";
}

function setup(domains: { domain: string; gitBranch: string | null }[], records: DnsRecord[] = []) {
	const removeCustomDomain = vi.fn().mockResolvedValue(true);
	const deleteRecord = vi.fn().mockResolvedValue(undefined);
	const deployment = {
		providerName: "vercel",
		previewDomain: "<branch-slug>-<app>.rando-id.dev",
		listBranchDomains: vi.fn().mockResolvedValue(domains),
		removeCustomDomain,
	} as unknown as Deployment;
	const dns = { listRecords: vi.fn().mockResolvedValue(records), deleteRecord } as unknown as Dns;
	const run = (extra = {}) =>
		removePreviewDomain({ deployment, dns, project: "p", app: "api", branch: "feat/x", ...extra });
	return { removeCustomDomain, deleteRecord, dns, run };
}

describe("removePreviewDomain", () => {
	it("removes the domain and only the CNAME of that exact name", async () => {
		const s = setup(
			[{ domain: HOST, gitBranch: "feat/x" }],
			[
				{ id: "1", type: "CNAME", name: HOST, content: "c" },
				{ id: "2", type: "CNAME", name: "www.rando-id.dev", content: "c" },
				{ id: "3", type: "TXT", name: HOST, content: "t" },
			]
		);
		const report = await s.run();
		expect(s.removeCustomDomain).toHaveBeenCalledWith("p", HOST);
		expect(s.deleteRecord).toHaveBeenCalledTimes(1);
		expect(s.deleteRecord).toHaveBeenCalledWith("rando-id.dev", "1");
		expect(report).toMatchObject({ status: "ok", hostname: HOST });
	});

	it("leaves a host assigned to another branch alone", async () => {
		const s = setup([{ domain: HOST, gitBranch: "main" }], [{ id: "1", type: "CNAME", name: HOST, content: "c" }]);
		expect((await s.run()).status).toBe("skip");
		expect(s.removeCustomDomain).not.toHaveBeenCalled();
		expect(s.deleteRecord).not.toHaveBeenCalled();
	});

	it("still clears a record when the domain is already gone", async () => {
		const s = setup([], [{ id: "1", type: "CNAME", name: `${HOST}.`, content: "c" }]);
		expect((await s.run()).message).toMatch(/domain already gone/);
		expect(s.removeCustomDomain).not.toHaveBeenCalled();
		expect(s.deleteRecord).toHaveBeenCalledWith("rando-id.dev", "1");
	});

	it("is a no-op when nothing is left", async () => {
		const s = setup([]);
		expect((await s.run()).message).toMatch(/already gone/);
	});

	it("writes nothing on a dry run", async () => {
		const s = setup(
			[{ domain: HOST, gitBranch: "feat/x" }],
			[{ id: "1", type: "CNAME", name: HOST, content: "c" }]
		);
		expect((await s.run({ dryRun: true })).status).toBe("dry-run");
		expect(s.removeCustomDomain).not.toHaveBeenCalled();
		expect(s.deleteRecord).not.toHaveBeenCalled();
	});

	it("works with no dns provider, skips a provider that cannot list, fails softly", async () => {
		const s = setup([{ domain: HOST, gitBranch: "feat/x" }]);
		expect((await s.run({ dns: undefined })).status).toBe("ok");
		expect(s.removeCustomDomain).toHaveBeenCalled();
		const bare = removePreviewDomain({
			deployment: { providerName: "x", previewDomain: "<branch-slug>.a.dev" } as unknown as Deployment,
			project: "p",
			app: "api",
			branch: "b",
		});
		expect((await bare).status).toBe("skip");
		const bad = removePreviewDomain({
			deployment: { providerName: "x", previewDomain: "bad" } as unknown as Deployment,
			project: "p",
			app: "api",
			branch: "b",
		});
		expect((await bad).status).toBe("fail");
	});

	it("fails, touching nothing, when the host is not one the pattern makes", async () => {
		mismatch.on = true;
		try {
			const s = setup([]);
			const report = await s.run();
			expect(report).toMatchObject({
				status: "fail",
				message: expect.stringContaining("is not a host the pattern"),
			});
		} finally {
			mismatch.on = false;
		}
	});

	it("says a host assigned to no branch is left alone", async () => {
		const s = setup([{ domain: HOST, gitBranch: null }]);
		expect((await s.run()).message).toMatch(/assigned to no branch/);
	});

	it("says it would remove the record too on a dry run, and skips a record with no id", async () => {
		const s = setup(
			[{ domain: HOST, gitBranch: "feat/x" }],
			[{ type: "CNAME", name: HOST, content: "c" } as DnsRecord]
		);
		expect((await s.run({ dryRun: true })).message).toBe(`would: remove ${HOST} and its record`);
		const real = await s.run();
		expect(s.deleteRecord).not.toHaveBeenCalled();
		expect(real.message).toBe(`removed ${HOST}`);
	});

	it("says it would remove only the host on a dry run when no record exists", async () => {
		const s = setup([{ domain: HOST, gitBranch: "feat/x" }]);
		expect((await s.run({ dryRun: true })).message).toBe(`would: remove ${HOST}`);
	});

	it("counts the records it deleted, singular and plural", async () => {
		const two = setup(
			[{ domain: HOST, gitBranch: "feat/x" }],
			[
				{ id: "1", type: "CNAME", name: HOST, content: "c" },
				{ id: "2", type: "CNAME", name: HOST, content: "c" },
			]
		);
		expect((await two.run()).message).toBe(`removed ${HOST}, 2 records`);
		const one = setup(
			[{ domain: HOST, gitBranch: "feat/x" }],
			[{ id: "1", type: "CNAME", name: HOST, content: "c" }]
		);
		expect((await one.run()).message).toBe(`removed ${HOST}, 1 record`);
	});

	it("skips, leaving the host alone, when the dns provider has no token", async () => {
		const s = setup([{ domain: HOST, gitBranch: "feat/x" }]);
		(s.dns.listRecords as ReturnType<typeof vi.fn>).mockRejectedValue(
			new AuthError("no Cloudflare API token found")
		);
		expect(await s.run()).toMatchObject({
			status: "skip",
			message: expect.stringContaining("HOLOCRON_CLOUDFLARE_TOKEN"),
		});
		expect(s.removeCustomDomain).not.toHaveBeenCalled();
	});
});
