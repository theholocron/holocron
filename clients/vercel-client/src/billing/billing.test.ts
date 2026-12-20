import { ProviderApiError } from "@theholocron/http-client";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createVercelClient } from "../index.js";

const RANGE = { from: "2026-11-01T00:00:00Z", to: "2026-12-01T00:00:00Z" };
const LINES = [
	{ ServiceName: "Build CPU Minutes", BilledCost: 1.5, ChargePeriodStart: "2026-11-30T08:00:00Z" },
	{ ServiceName: "Fast Data Transfer", BilledCost: 0.25, ChargePeriodStart: "2026-11-29T08:00:00Z" },
];

function jsonLines(rows: unknown[]): string {
	return rows.map((row) => JSON.stringify(row)).join("\n") + "\n\n";
}

function recorder(response: Response | Error) {
	const calls: Array<{ url: string; headers: Record<string, string> }> = [];
	const fetch = (async (url: URL, init?: RequestInit) => {
		calls.push({ url: String(url), headers: init?.headers as Record<string, string> });
		if (response instanceof Error) throw response;
		return response;
	}) as unknown as typeof globalThis.fetch;
	return { fetch, calls };
}

afterEach(() => vi.unstubAllGlobals());

describe("billing.charges", () => {
	it("GET /v1/billing/charges with the range and the team, one record per line, blank lines skipped", async () => {
		const { fetch, calls } = recorder(new Response(jsonLines(LINES)));
		const client = createVercelClient({ token: "t0k", teamId: "team_abc", fetch });
		const charges = await client.billing.charges(RANGE);
		expect(charges).toEqual(LINES);
		const url = new URL(calls[0]!.url);
		expect(url.origin).toBe("https://api.vercel.com");
		expect(url.pathname).toBe("/v1/billing/charges");
		expect(url.searchParams.get("from")).toBe(RANGE.from);
		expect(url.searchParams.get("to")).toBe(RANGE.to);
		expect(url.searchParams.get("teamId")).toBe("team_abc");
		expect(calls[0]!.headers.authorization).toBe("Bearer t0k");
	});

	it("leaves teamId out for a personal account and honours a base URL", async () => {
		const { fetch, calls } = recorder(new Response(""));
		const client = createVercelClient({ token: "t", baseUrl: "https://example.test", fetch });
		expect(await client.billing.charges(RANGE)).toEqual([]);
		const url = new URL(calls[0]!.url);
		expect(url.origin).toBe("https://example.test");
		expect(url.searchParams.has("teamId")).toBe(false);
	});

	it("uses the global fetch when none is given", async () => {
		const spy = vi.fn(async () => new Response(jsonLines(LINES.slice(0, 1))));
		vi.stubGlobal("fetch", spy);
		const client = createVercelClient({ token: "t" });
		expect(await client.billing.charges(RANGE)).toHaveLength(1);
		expect(spy).toHaveBeenCalledTimes(1);
	});

	it("throws a ProviderApiError with the status and the body on a refusal", async () => {
		const { fetch } = recorder(new Response("forbidden", { status: 403 }));
		const err = await createVercelClient({ token: "t", fetch })
			.billing.charges(RANGE)
			.catch((e: unknown) => e);
		expect(err).toBeInstanceOf(ProviderApiError);
		expect((err as ProviderApiError).status).toBe(403);
		expect((err as ProviderApiError).details).toBe("forbidden");
	});

	it("wraps a transport error with status 0", async () => {
		const { fetch } = recorder(new TypeError("network down"));
		const err = await createVercelClient({ token: "t", fetch })
			.billing.charges(RANGE)
			.catch((e: unknown) => e);
		expect(err).toBeInstanceOf(ProviderApiError);
		expect((err as ProviderApiError).status).toBe(0);
		expect((err as ProviderApiError).message).toContain("network down");
	});
});
