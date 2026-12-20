import { describe, expect, it } from "vitest";

import { heldDomainMessage } from "./held-domain-message.js";

const base = { providerName: "vercel", domain: "rando.id", deploymentId: "dpl_new", served: "dpl_old" };

describe("heldDomainMessage", () => {
	it("names the domain, the deployment, what the domain serves, each failed check and the page", () => {
		const message = heldDomainMessage({
			...base,
			record: {
				checks: [
					{ name: "deployment-alias", state: "failed" },
					{ name: "lint", state: "succeeded" },
					{ name: "clerk-dns", state: "failed" },
				],
				inspectUrl: "https://vercel.com/acme/web/new",
			},
		});
		expect(message).toContain("domain rando.id was not assigned to deployment dpl_new (it still serves dpl_old)");
		expect(message).toContain("failed checks: deployment-alias (failed), clerk-dns (failed)");
		expect(message).not.toContain("lint");
		expect(message).toContain(
			"The fix is to read the failed check on the deployment page, https://vercel.com/acme/web/new,"
		);
		expect(message).toContain("vercel's API gives a check's state and not its message");
		expect(message).toContain("Nothing was promoted: a promote forces the domain past the deployment checks");
	});

	it("says the domain serves no deployment when it has no alias, and leaves the link out when there is none", () => {
		const message = heldDomainMessage({
			...base,
			served: null,
			record: { checks: [{ name: "deployment-alias", state: "failed" }] },
		});
		expect(message).toContain("(it serves no deployment)");
		expect(message).toContain("on the deployment page, because vercel's API");
		expect(message).not.toContain("https://");
	});

	it("says no check is failed when none is, with checks listed or not", () => {
		for (const record of [{ checks: [{ name: "lint", state: "succeeded" }] }, {}]) {
			const message = heldDomainMessage({ ...base, record });
			expect(message).toContain("no deployment check is failed, so the domain may still be assigning");
			expect(message).toContain("read the deployment's checks on the deployment page");
		}
	});

	it("says the checks could not be read when the deployment could not be", () => {
		const message = heldDomainMessage({ ...base, record: undefined });
		expect(message).toContain("its deployment checks could not be read");
		expect(message).toContain("read the deployment's checks on the deployment page");
	});
});
