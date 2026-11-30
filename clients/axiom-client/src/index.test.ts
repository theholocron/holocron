import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createAxiomClient } from "./index.js";

const TOKEN = "xaat-test-token";

function makeClient(responses: Parameters<typeof stubFetch>[0]) {
	const { fetch, calls } = stubFetch(responses);
	const client = createAxiomClient({ token: TOKEN, fetch });
	return { client, calls };
}

describe("createAxiomClient", () => {
	it("sends Bearer authorization header", async () => {
		const { client, calls } = makeClient([{ body: { id: "u1" } }]);
		await client.user.me();
		expect(calls[0]?.headers.authorization).toBe(`Bearer ${TOKEN}`);
	});

	it("targets the default Axiom base URL", async () => {
		const { client, calls } = makeClient([{ body: { id: "u1" } }]);
		await client.user.me();
		expect(calls[0]?.url).toContain("https://api.axiom.co");
	});

	it("respects baseUrl override", async () => {
		const { fetch, calls } = stubFetch([{ body: { id: "u1" } }]);
		const client = createAxiomClient({ token: TOKEN, baseUrl: "https://axiom.test", fetch });
		await client.user.me();
		expect(calls[0]?.url).toContain("https://axiom.test");
	});

	it("throws ProviderApiError on non-2xx response", async () => {
		const { fetch } = stubFetch([{ status: 401, body: { message: "invalid token" } }]);
		const client = createAxiomClient({ token: TOKEN, fetch });
		const err = await client.user.me().catch((e: unknown) => e);
		expect((err as Error).name).toBe("ProviderApiError");
	});
});

describe("user.me", () => {
	it("GET /v2/user", async () => {
		const { client, calls } = makeClient([{ body: { id: "u1", name: "Dev", email: "dev@acme.com" } }]);
		const result = await client.user.me();
		expect(calls[0]?.url).toContain("/v2/user");
		expect(calls[0]?.method).toBe("GET");
		expect(result).toEqual({ id: "u1", name: "Dev", email: "dev@acme.com" });
	});
});

describe("datasets.get", () => {
	it("GET /v2/datasets/:name", async () => {
		const { client, calls } = makeClient([{ body: { id: "d1", name: "logs" } }]);
		const result = await client.datasets.get("logs");
		expect(calls[0]?.url).toContain("/v2/datasets/logs");
		expect(calls[0]?.method).toBe("GET");
		expect(result).toEqual({ id: "d1", name: "logs" });
	});

	it("URL-encodes the dataset name", async () => {
		const { client, calls } = makeClient([{ body: { id: "d1", name: "my logs" } }]);
		await client.datasets.get("my logs");
		expect(calls[0]?.url).toContain("/v2/datasets/my%20logs");
	});
});

describe("datasets.list", () => {
	it("GET /v2/datasets", async () => {
		const { client, calls } = makeClient([{ body: [{ id: "d1", name: "logs" }] }]);
		const result = await client.datasets.list();
		expect(calls[0]?.url).toContain("/v2/datasets");
		expect(calls[0]?.method).toBe("GET");
		expect(result).toEqual([{ id: "d1", name: "logs" }]);
	});
});

describe("datasets.ingest", () => {
	it("POST /v1/datasets/:name/ingest with the events", async () => {
		const { client, calls } = makeClient([{ body: { ingested: 0 } }]);
		await client.datasets.ingest("my logs", []);
		expect(calls[0]?.url).toContain("/v1/datasets/my%20logs/ingest");
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.body).toEqual([]);
	});
});

describe("datasets.query", () => {
	it("POST /v1/datasets/_apl in tabular format", async () => {
		const { client, calls } = makeClient([{ body: { tables: [] } }]);
		await client.datasets.query({ apl: "['logs'] | take 1" });
		expect(calls[0]?.url).toContain("/v1/datasets/_apl");
		expect(calls[0]?.url).toContain("format=tabular");
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.body).toEqual({ apl: "['logs'] | take 1" });
	});
});

describe("tokens.create", () => {
	const caps = { logs: { ingest: { Access: "allow", Actions: ["create"] } } } as const;

	it("posts to /v2/tokens with the org id header and returns the secret", async () => {
		const { fetch, calls } = stubFetch([{ body: { id: "t1", name: "n", token: "xaat-new" } }]);
		const client = createAxiomClient({ token: "pat", orgId: "acme-1a2b", fetch });
		const made = await client.tokens.create({ name: "n", datasetCapabilities: caps as never });
		expect(made.token).toBe("xaat-new");
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toContain("/v2/tokens");
		expect(calls[0]?.headers["x-axiom-org-id"]).toBe("acme-1a2b");
		expect(calls[0]?.body).toEqual({ name: "n", datasetCapabilities: caps });
	});

	it("sends no org header without an orgId", async () => {
		const { client, calls } = makeClient([{ body: { id: "u1" } }]);
		await client.user.me();
		expect(calls[0]?.headers["x-axiom-org-id"]).toBeUndefined();
	});
});

describe("tokens.delete", () => {
	it("DELETEs /v2/tokens/{id} with the id encoded", async () => {
		const { fetch, calls } = stubFetch([{ status: 204 }]);
		const client = createAxiomClient({ token: "pat", orgId: "acme-1a2b", fetch });
		await client.tokens.delete("a/b");
		expect(calls[0]?.method).toBe("DELETE");
		expect(calls[0]?.url).toContain("/v2/tokens/a%2Fb");
		expect(calls[0]?.headers["x-axiom-org-id"]).toBe("acme-1a2b");
	});
});

describe("datasets.create", () => {
	it("POST /v2/datasets", async () => {
		const { client, calls } = makeClient([{ status: 201, body: { id: "d2", name: "new-logs" } }]);
		const result = await client.datasets.create({ name: "new-logs", description: "test dataset" });
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toContain("/v2/datasets");
		expect(calls[0]?.body).toEqual({ name: "new-logs", description: "test dataset" });
		expect(result).toEqual({ id: "d2", name: "new-logs" });
	});
});
