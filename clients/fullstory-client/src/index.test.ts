import { ProviderApiError } from "@theholocron/http-client";
import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createFullStoryClient } from "./index.js";

const KEY = "na1.test-key";

function makeClient(responses: Parameters<typeof stubFetch>[0]) {
	const { fetch, calls } = stubFetch(responses);
	const client = createFullStoryClient({ apiKey: KEY, fetch });
	return { client, calls };
}

const QUOTAS = {
	session_quota: { usage: "1", limit: "100", period_start: "2026-12-01", period_end: "2027-01-01" },
	server_event_quota: { usage: "2", limit: "50", period_start: "2026-12-01", period_end: "2027-01-01" },
};

describe("createFullStoryClient", () => {
	it("sends the key as Basic authorization", async () => {
		const { client, calls } = makeClient([{ body: QUOTAS }]);
		await client.organization.quotas();
		expect(calls[0]?.headers.authorization).toBe(`Basic ${KEY}`);
	});

	it("targets api.fullstory.com by default and honors baseUrl", async () => {
		const first = makeClient([{ body: QUOTAS }]);
		await first.client.organization.quotas();
		expect(first.calls[0]?.url).toBe("https://api.fullstory.com/v2/organization/quotas");

		const { fetch, calls } = stubFetch([{ body: QUOTAS }]);
		await createFullStoryClient({ apiKey: KEY, baseUrl: "https://example.test/", fetch }).organization.quotas();
		expect(calls[0]?.url).toBe("https://example.test/v2/organization/quotas");
	});

	it("surfaces an error status as a ProviderApiError", async () => {
		const { client } = makeClient([
			{ status: 401, body: { message: "access is unauthorized", code: "unauthorized" } },
		]);
		const err = await client.organization.quotas().catch((e: unknown) => e);
		expect(err).toBeInstanceOf(ProviderApiError);
		expect((err as ProviderApiError).status).toBe(401);
	});
});

describe("organization", () => {
	it("returns the quotas", async () => {
		const { client } = makeClient([{ body: QUOTAS }]);
		expect((await client.organization.quotas()).session_quota.limit).toBe("100");
	});
});

describe("users", () => {
	it("creates a user with a POST to /v2/users", async () => {
		const { client, calls } = makeClient([{ body: { id: "42" } }]);
		const out = await client.users.create({ uid: "u1", email: "a@b.c", properties: { plan: "pro" } });
		expect(out).toEqual({ id: "42" });
		expect(calls[0]).toMatchObject({ method: "POST", url: "https://api.fullstory.com/v2/users" });
		expect(calls[0]?.body).toEqual({ uid: "u1", email: "a@b.c", properties: { plan: "pro" } });
	});

	it("gets a user by id, encoding it and sending include_schema", async () => {
		const { client, calls } = makeClient([{ body: { id: "a/b" } }]);
		await client.users.get("a/b", { include_schema: true });
		expect(calls[0]?.url).toBe("https://api.fullstory.com/v2/users/a%2Fb?include_schema=true");
	});

	it("gets a user with no options", async () => {
		const { client, calls } = makeClient([{ body: { id: "7" } }]);
		await client.users.get("7");
		expect(calls[0]?.url).toBe("https://api.fullstory.com/v2/users/7");
	});

	it("lists users with filters, leaving unset ones out", async () => {
		const { client, calls } = makeClient([{ body: { results: [], total_records: "0" } }]);
		const page = await client.users.list({ email: "a@b.c", is_identified: true, uid: undefined });
		expect(page.results).toEqual([]);
		expect(calls[0]?.url).toBe("https://api.fullstory.com/v2/users?email=a%40b.c&is_identified=true");
	});

	it("lists users with no filters", async () => {
		const { client, calls } = makeClient([{ body: { results: [] } }]);
		await client.users.list();
		expect(calls[0]?.url).toBe("https://api.fullstory.com/v2/users");
	});

	it("updates a user with a POST to /v2/users/{id}", async () => {
		const { client, calls } = makeClient([{ body: { id: "42" } }]);
		await client.users.update("42", { display_name: "Ada" });
		expect(calls[0]).toMatchObject({ method: "POST", url: "https://api.fullstory.com/v2/users/42" });
	});

	it("deletes a user by id", async () => {
		const { client, calls } = makeClient([{ body: {} }]);
		await expect(client.users.delete("42")).resolves.toBeUndefined();
		expect(calls[0]).toMatchObject({ method: "DELETE", url: "https://api.fullstory.com/v2/users/42" });
	});
});

describe("events", () => {
	it("sends an event with a POST to /v2/events", async () => {
		const { client, calls } = makeClient([{ body: {} }]);
		await expect(
			client.events.create({ name: "Support Ticket", user: { uid: "u1" }, session: { use_most_recent: true } })
		).resolves.toBeUndefined();
		expect(calls[0]).toMatchObject({ method: "POST", url: "https://api.fullstory.com/v2/events" });
		expect((calls[0]?.body as { name: string }).name).toBe("Support Ticket");
	});

	it("reports a full session as a 400", async () => {
		const { client } = makeClient([
			{ status: 400, body: { message: "full", code: "session_page_limit_exceeded" } },
		]);
		const err = await client.events.create({ name: "x" }).catch((e: unknown) => e);
		expect((err as ProviderApiError).status).toBe(400);
	});
});

describe("sessions", () => {
	it("lists sessions of a user", async () => {
		const { client, calls } = makeClient([
			{
				body: {
					results: [
						{ id: "1:2", app_url: "https://app.fullstory.com/x", created_time: "2026-12-01T00:00:00Z" },
					],
				},
			},
		]);
		const out = await client.sessions.list({ uid: "u1", limit: 5 });
		expect(out.results[0]?.id).toBe("1:2");
		expect(calls[0]?.url).toBe("https://api.fullstory.com/v2/sessions?uid=u1&limit=5");
	});
});
