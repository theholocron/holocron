import { describe, expect, it, vi } from "vitest";

import { checkDomainAssigned } from "./app-domain-assigned.js";
import type { CheckDomainAssignedInput } from "./app-domain-assigned.type.js";

const heldRecord = {
	id: "dpl_new",
	url: "web.vercel.app",
	branch: null,
	status: "ready" as const,
	checks: [{ name: "deployment-alias", state: "failed" }],
	inspectUrl: "https://vercel.com/acme/web/new",
};

function setup(served: Array<string | null | Error>, record: unknown = heldRecord) {
	const domainDeployment = vi.fn();
	for (const answer of served) {
		if (answer instanceof Error) domainDeployment.mockRejectedValueOnce(answer);
		else domainDeployment.mockResolvedValueOnce(answer);
	}
	const getDeployment = vi.fn(async () => {
		if (record instanceof Error) throw record;
		return record;
	});
	const sleep = vi.fn(async () => {});
	const run = (over: Partial<CheckDomainAssignedInput> = {}) =>
		checkDomainAssigned({
			deployment: { providerName: "vercel", domainDeployment, getDeployment } as never,
			domain: "rando.id",
			deploymentId: "dpl_new",
			wait: { attempts: 3, intervalMs: 7, sleep },
			...over,
		});
	return { domainDeployment, getDeployment, sleep, run };
}

describe("checkDomainAssigned", () => {
	it("passes at once when the domain already serves the deployment", async () => {
		const s = setup(["dpl_new"]);
		expect(await s.run()).toEqual({ status: "ok", message: "rando.id serves dpl_new" });
		expect(s.domainDeployment).toHaveBeenCalledWith("rando.id");
		expect(s.sleep).not.toHaveBeenCalled();
		expect(s.getDeployment).not.toHaveBeenCalled();
	});

	it("waits for a domain that is a moment behind, then passes", async () => {
		const s = setup(["dpl_old", null, "dpl_new"]);
		expect((await s.run()).status).toBe("ok");
		expect(s.domainDeployment).toHaveBeenCalledTimes(3);
		expect(s.sleep.mock.calls).toEqual([[7], [7]]);
	});

	it("fails after the last read, naming the domain, the deployment, the failed check and the page", async () => {
		const s = setup(["dpl_old", "dpl_old", "dpl_old"]);
		const result = await s.run();
		expect(s.domainDeployment).toHaveBeenCalledTimes(3);
		expect(s.sleep).toHaveBeenCalledTimes(2);
		expect(s.getDeployment).toHaveBeenCalledWith("dpl_new");
		expect(result.status).toBe("fail");
		expect(result.message).toContain(
			"domain rando.id was not assigned to deployment dpl_new (it still serves dpl_old)"
		);
		expect(result.message).toContain("failed checks: deployment-alias (failed)");
		expect(result.message).toContain("https://vercel.com/acme/web/new");
	});

	it("never promotes: it only reads the domain and the deployment", async () => {
		const s = setup(["dpl_old"]);
		const deployment = {
			providerName: "vercel",
			domainDeployment: s.domainDeployment,
			getDeployment: s.getDeployment,
			ensureCustomDomain: vi.fn(),
		};
		await s.run({ deployment: deployment as never, wait: { attempts: 1 } });
		expect(deployment.ensureCustomDomain).not.toHaveBeenCalled();
	});

	it("reads the domain once when attempts is below one", async () => {
		const s = setup(["dpl_old"]);
		expect((await s.run({ wait: { attempts: 0, sleep: s.sleep } })).status).toBe("fail");
		expect(s.domainDeployment).toHaveBeenCalledTimes(1);
		expect(s.sleep).not.toHaveBeenCalled();
	});

	it("still fails when the deployment cannot be read, without its checks", async () => {
		const s = setup([null], new Error("403"));
		const result = await s.run({ wait: { attempts: 1 } });
		expect(result.status).toBe("fail");
		expect(result.message).toContain("(it serves no deployment)");
		expect(result.message).toContain("its deployment checks could not be read");
	});

	it("fails when the domain cannot be read", async () => {
		const s = setup([new Error("500 boom")]);
		const result = await s.run();
		expect(result).toEqual({ status: "fail", message: "cannot read which deployment rando.id serves: 500 boom" });
		expect(s.sleep).not.toHaveBeenCalled();
	});

	it("skips when the provider cannot say which deployment a domain serves", async () => {
		const result = await checkDomainAssigned({
			deployment: { providerName: "netlify", getDeployment: vi.fn() } as never,
			domain: "rando.id",
			deploymentId: "dpl_new",
		});
		expect(result).toEqual({
			status: "skipped",
			message: "netlify cannot say which deployment rando.id serves, so it was not checked",
		});
	});

	it("waits with the real clock and the defaults when none is given", async () => {
		const answer = vi.fn().mockResolvedValueOnce("dpl_old").mockResolvedValueOnce("dpl_new");
		const deployment = { providerName: "vercel", domainDeployment: answer, getDeployment: vi.fn() } as never;
		// Two reads, so one real wait of 1 ms; the attempts default (5) is not reached.
		const result = await checkDomainAssigned({
			deployment,
			domain: "rando.id",
			deploymentId: "dpl_new",
			wait: { intervalMs: 1 },
		});
		expect(result.status).toBe("ok");
		expect(answer).toHaveBeenCalledTimes(2);
	});

	it("uses the default attempts and interval when no wait options are given", async () => {
		const answer = vi.fn().mockResolvedValueOnce("dpl_new");
		const result = await checkDomainAssigned({
			deployment: { providerName: "vercel", domainDeployment: answer, getDeployment: vi.fn() } as never,
			domain: "rando.id",
			deploymentId: "dpl_new",
		});
		expect(result.status).toBe("ok");
	});
});
