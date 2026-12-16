import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createNeonClient } from "../index.js";

function makeClient(responses: Parameters<typeof stubFetch>[0]) {
	const { fetch, calls } = stubFetch(responses);
	return { client: createNeonClient({ token: "neon-test-key", fetch }), calls };
}

describe("projects.get", () => {
	it("GET /projects/{id}", async () => {
		const { client, calls } = makeClient([{ body: { project: { id: "p1", name: "app" } } }]);
		const result = await client.projects.get("p1");
		expect(calls[0]?.url).toMatch(/\/projects\/p1$/);
		expect(result.project.name).toBe("app");
	});
});

describe("projects.list", () => {
	it("GET /projects with no query by default", async () => {
		const { client, calls } = makeClient([{ body: { projects: [{ id: "p1", org_id: "org-1" }] } }]);
		const result = await client.projects.list();
		expect(calls[0]?.method).toBe("GET");
		expect(calls[0]?.url).toMatch(/\/projects$/);
		expect(result.projects[0]?.org_id).toBe("org-1");
	});

	it("sends limit and org_id when given", async () => {
		const { client, calls } = makeClient([{ body: { projects: [] } }]);
		await client.projects.list({ limit: 1, org_id: "org-9" });
		expect(calls[0]?.url).toMatch(/\/projects\?limit=1&org_id=org-9$/);
	});
});
