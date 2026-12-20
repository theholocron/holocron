import { describe, expect, it, vi } from "vitest";

import { createPlugin } from "./index.js";
import { readUsage } from "./read-usage.js";
import type { VercelClient } from "./rest.js";

const RANGE = { since: "2026-11-01T00:00:00.000Z", until: "2026-12-01T00:00:00.000Z" };

function clientWith(charges: unknown[]): { client: () => VercelClient; spy: ReturnType<typeof vi.fn> } {
	const spy = vi.fn(async () => charges);
	return { client: () => ({ billing: { charges: spy } }) as unknown as VercelClient, spy };
}

describe("readUsage", () => {
	it("asks for the range and maps each charge to a service, a day and a cost", async () => {
		const { client, spy } = clientWith([
			{
				ServiceName: "Build CPU Minutes",
				BilledCost: 1.5,
				BillingCurrency: "EUR",
				ChargePeriodStart: "2026-11-30T08:00:00Z",
			},
			{ ServiceName: "Fast Data Transfer", BilledCost: 0.25, ChargePeriodStart: "2026-11-29T08:00:00Z" },
		]);
		const data = await readUsage(client)(RANGE);
		expect(spy).toHaveBeenCalledWith({ from: RANGE.since, to: RANGE.until });
		expect(data).toEqual({
			currency: "EUR",
			charges: [
				{ service: "Build CPU Minutes", day: "2026-11-30", cost: 1.5 },
				{ service: "Fast Data Transfer", day: "2026-11-29", cost: 0.25 },
			],
		});
	});

	it("says USD when there are no charges to name a currency", async () => {
		expect(await readUsage(clientWith([]).client)(RANGE)).toEqual({ currency: "USD", charges: [] });
	});
});

describe("createPlugin usage", () => {
	it("offers usage, read through the Vercel billing API with the plugin's token and team", async () => {
		const fetch = vi.fn(
			async (_url: URL) =>
				new Response(
					JSON.stringify({
						ServiceName: "Build CPU Minutes",
						BilledCost: 2,
						ChargePeriodStart: "2026-11-30T08:00:00Z",
					})
				)
		) as unknown as typeof globalThis.fetch;
		const plugin = createPlugin({ cliToken: "pat-test", teamId: "team_1", fetch });
		const data = await plugin.usage(RANGE);
		expect(data.charges).toEqual([{ service: "Build CPU Minutes", day: "2026-11-30", cost: 2 }]);
		const url = new URL(String(vi.mocked(fetch).mock.calls[0]![0]));
		expect(url.pathname).toBe("/v1/billing/charges");
		expect(url.searchParams.get("teamId")).toBe("team_1");
	});
});
