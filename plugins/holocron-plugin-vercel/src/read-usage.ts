import type { ReadUsage } from "@theholocron/cli";

import type { VercelClient } from "./rest.js";

/**
 * `holocron probe usage --vercel`: what the team was billed in the period, from `GET /v1/billing/charges`, as one
 * charge per service and day (the API lists one per project as well; the CLI adds them up). Read-only.
 */
export function readUsage(client: () => VercelClient): ReadUsage {
	return async (range) => {
		const charges = await client().billing.charges({ from: range.since, to: range.until });
		return {
			currency: charges[0]?.BillingCurrency ?? "USD",
			charges: charges.map((c) => ({
				service: c.ServiceName,
				day: c.ChargePeriodStart.slice(0, 10),
				cost: c.BilledCost,
			})),
		};
	};
}
