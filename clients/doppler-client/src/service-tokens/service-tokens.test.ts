import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createDopplerClient } from "../index.js";

function makeClient(responses: Parameters<typeof stubFetch>[0]) {
	const { fetch, calls } = stubFetch(responses);
	return { client: createDopplerClient({ token: "dp.pt.test", fetch }), calls };
}

describe("serviceTokens", () => {
	it("POST /configs/config/tokens with the project, config, name, access and expiry", async () => {
		const { client, calls } = makeClient([{ body: { key: "dp.st.x", slug: "s1", expires_at: null } }]);
		const made = await client.serviceTokens.create({
			project: "p",
			config: "prd",
			name: "n",
			access: "read",
			expireAt: "2027-01-01T00:00:00.000Z",
		});
		expect(made).toMatchObject({ key: "dp.st.x", slug: "s1" });
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toContain("/v3/configs/config/tokens");
		expect(calls[0]?.body).toEqual({
			project: "p",
			config: "prd",
			name: "n",
			access: "read",
			expire_at: "2027-01-01T00:00:00.000Z",
		});
	});

	it("DELETE /configs/config/tokens/token with the project, config and slug in the body", async () => {
		const { client, calls } = makeClient([{ body: { success: true } }]);
		const res = await client.serviceTokens.delete("p", "prd", "a/b slug");
		expect(res.success).toBe(true);
		expect(calls[0]?.method).toBe("DELETE");
		expect(calls[0]?.url).toMatch(/\/v3\/configs\/config\/tokens\/token$/);
		expect(calls[0]?.body).toEqual({ project: "p", config: "prd", slug: "a/b slug" });
	});
});
