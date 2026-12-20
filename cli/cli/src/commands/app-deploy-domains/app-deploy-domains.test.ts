import { describe, expect, it, vi } from "vitest";

import { checkDeployedDomains } from "./app-deploy-domains.js";
import type { CheckDeployedDomainsInput } from "./app-deploy-domains.type.js";

const held = {
	id: "dpl_new",
	url: "web.vercel.app",
	branch: null,
	status: "ready" as const,
	checks: [{ name: "deployment-alias", state: "failed" }],
};

function setup(served: Record<string, string | null>, branchDomains?: { domain: string; gitBranch: string }[]) {
	const domainDeployment = vi.fn(async (host: string) => served[host] ?? null);
	const getDeployment = vi.fn(async () => held);
	const print = vi.fn();
	const run = (over: Partial<CheckDeployedDomainsInput> = {}) =>
		checkDeployedDomains({
			deployment: { providerName: "vercel", domainDeployment, getDeployment, branchDomains } as never,
			target: "production",
			domain: "rando.id",
			branch: undefined,
			deploymentId: "dpl_new",
			print,
			wait: { attempts: 1 },
			...over,
		});
	return { domainDeployment, print, run };
}

describe("checkDeployedDomains", () => {
	it("passes a production domain that serves the deployment, and says so", async () => {
		const s = setup({ "rando.id": "dpl_new" });
		expect(await s.run()).toEqual([]);
		expect(s.print).toHaveBeenCalledWith(expect.stringContaining("rando.id serves dpl_new"));
	});

	it("returns the failure for a production domain that was held back, and prints nothing for it", async () => {
		const s = setup({ "rando.id": "dpl_old" });
		const failures = await s.run();
		expect(failures).toHaveLength(1);
		expect(failures[0]).toContain(
			"domain rando.id was not assigned to deployment dpl_new (it still serves dpl_old)"
		);
		expect(failures[0]).toContain("deployment-alias (failed)");
		expect(s.print).not.toHaveBeenCalled();
	});

	it("checks nothing for a production app that declares no domain", async () => {
		const s = setup({});
		expect(await s.run({ domain: undefined })).toEqual([]);
		expect(s.domainDeployment).not.toHaveBeenCalled();
	});

	it("never reads the production domain for a preview, which is staged by design", async () => {
		const s = setup({ "rando.id": "dpl_old" });
		expect(await s.run({ target: "preview" })).toEqual([]);
		expect(s.domainDeployment).not.toHaveBeenCalled();
	});

	it("only warns when a branch domain of the labelled branch did not move", async () => {
		const s = setup({ "web.preview.dev": "dpl_old", "ok.preview.dev": "dpl_new" }, [
			{ domain: "web.preview.dev", gitBranch: "preview" },
			{ domain: "ok.preview.dev", gitBranch: "preview" },
			{ domain: "other.preview.dev", gitBranch: "other" },
		]);
		expect(await s.run({ target: "preview", branch: "preview" })).toEqual([]);
		expect(s.domainDeployment.mock.calls.map(([host]) => host)).toEqual(["web.preview.dev", "ok.preview.dev"]);
		const lines = s.print.mock.calls.map(([line]) => line as string);
		expect(lines[0]).toContain("domain web.preview.dev was not assigned to deployment dpl_new");
		expect(lines[0]).toContain("⚠");
		expect(lines[1]).toContain("ok.preview.dev serves dpl_new");
	});

	it("checks no branch domain for a preview that was not labelled, or whose app declares none", async () => {
		const withDomains = setup({}, [{ domain: "web.preview.dev", gitBranch: "preview" }]);
		expect(await withDomains.run({ target: "preview", branch: undefined })).toEqual([]);
		expect(withDomains.domainDeployment).not.toHaveBeenCalled();
		const without = setup({});
		expect(await without.run({ target: "preview", branch: "preview" })).toEqual([]);
		expect(without.domainDeployment).not.toHaveBeenCalled();
	});

	it("prints a skip when the provider cannot say which deployment a domain serves", async () => {
		const print = vi.fn();
		const failures = await checkDeployedDomains({
			deployment: { providerName: "netlify", getDeployment: vi.fn() } as never,
			target: "production",
			domain: "rando.id",
			branch: undefined,
			deploymentId: "dpl_new",
			print,
		});
		expect(failures).toEqual([]);
		expect(print).toHaveBeenCalledWith(
			expect.stringContaining("netlify cannot say which deployment rando.id serves")
		);
	});
});
