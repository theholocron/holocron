import { ProviderApiError } from "@theholocron/http-client";
import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createBetterAuthClient } from "../index.js";

const URL_ = "https://app.example.com";
const USER = { id: "u1", email: "jane@example.com", name: "Jane" };

function client(responses: Parameters<typeof stubFetch>[0]) {
	const { fetch, calls } = stubFetch(responses);
	return { client: createBetterAuthClient({ token: "key_1", url: URL_, fetch }), calls };
}

describe("users.list", () => {
	it("GETs /admin/list-users with no query by default", async () => {
		const { client: c, calls } = client([{ body: { users: [USER], total: 1 } }]);
		const page = await c.users.list();
		expect(calls[0]?.method).toBe("GET");
		expect(calls[0]?.url).toBe("https://app.example.com/api/auth/admin/list-users");
		expect(page.total).toBe(1);
	});

	it("sends every filter as a query parameter", async () => {
		const { client: c, calls } = client([{ body: { users: [], total: 0 } }]);
		await c.users.list({
			searchValue: "jane@example.com",
			searchField: "email",
			searchOperator: "contains",
			limit: 5,
			offset: 10,
			sortBy: "createdAt",
			sortDirection: "desc",
		});
		const params = new globalThis.URL(calls[0]?.url ?? "").searchParams;
		expect(Object.fromEntries(params)).toEqual({
			searchValue: "jane@example.com",
			searchField: "email",
			searchOperator: "contains",
			limit: "5",
			offset: "10",
			sortBy: "createdAt",
			sortDirection: "desc",
		});
	});

	it("keeps a limit of 0 and an empty search term", async () => {
		const { client: c, calls } = client([{ body: { users: [], total: 0 } }]);
		await c.users.list({ limit: 0, searchValue: "" });
		const params = new globalThis.URL(calls[0]?.url ?? "").searchParams;
		expect(params.get("limit")).toBe("0");
		expect(params.get("searchValue")).toBe("");
	});
});

describe("users.get", () => {
	it("GETs /admin/get-user with the id in the query", async () => {
		const { client: c, calls } = client([{ body: USER }]);
		const user = await c.users.get("u1");
		expect(calls[0]?.url).toBe("https://app.example.com/api/auth/admin/get-user?id=u1");
		expect(user.email).toBe("jane@example.com");
	});
});

describe("users.create", () => {
	it("POSTs the fields and returns a user the server answers at the top level", async () => {
		const { client: c, calls } = client([{ body: USER }]);
		const user = await c.users.create({ email: USER.email, password: "pw", name: "Jane", role: "admin" });
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toBe("https://app.example.com/api/auth/admin/create-user");
		expect(calls[0]?.body).toEqual({ email: USER.email, password: "pw", name: "Jane", role: "admin" });
		expect(user.id).toBe("u1");
	});

	it("returns the user when the server wraps it as { user }", async () => {
		const { client: c } = client([{ body: { user: USER } }]);
		expect((await c.users.create({ email: USER.email, password: "pw", name: "Jane" })).id).toBe("u1");
	});

	it("rejects with ProviderApiError when the server refuses", async () => {
		const { client: c } = client([{ status: 403, text: "forbidden" }]);
		const err = await c.users.create({ email: USER.email, password: "pw", name: "Jane" }).catch((e: unknown) => e);
		expect(err).toBeInstanceOf(ProviderApiError);
		expect((err as ProviderApiError).status).toBe(403);
	});
});

describe("users.remove", () => {
	it("POSTs /admin/remove-user with the user id", async () => {
		const { client: c, calls } = client([{ body: { success: true } }]);
		await c.users.remove("u1");
		expect(calls[0]?.url).toBe("https://app.example.com/api/auth/admin/remove-user");
		expect(calls[0]?.body).toEqual({ userId: "u1" });
	});
});
