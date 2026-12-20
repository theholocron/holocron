import { ProviderApiError } from "@theholocron/http-client";

import type { VercelClientOptions } from "../utils.js";

/** One line of `GET /v1/billing/charges`, in the FOCUS billing format. Only the fields Holocron reads are typed. */
export interface VercelCharge {
	/** What was billed (`Build CPU Minutes`, `Fast Data Transfer`). */
	ServiceName: string;
	/** The cost billed for the charge period, in `BillingCurrency`. */
	BilledCost: number;
	/** The currency the cost is in (`USD`). */
	BillingCurrency?: string;
	/** When the charge period starts, an ISO timestamp. */
	ChargePeriodStart: string;
	/** When the charge period ends, an ISO timestamp. */
	ChargePeriodEnd?: string;
	/** The amount used, in `ConsumedUnit`. */
	ConsumedQuantity?: number;
	/** The unit of `ConsumedQuantity` (`minute`, `GB`). */
	ConsumedUnit?: string;
	/** The project the charge belongs to, when it has one. */
	Tags?: { ProjectId?: string; ProjectName?: string } | null;
}

/** The range of `billing.charges()`: ISO timestamps. */
export interface VercelChargesRange {
	/** The start of the period. */
	from: string;
	/** The end of the period. */
	to: string;
}

/**
 * The billing group. It does not use the shared REST client, because the charges come back as JSON lines (one object
 * per line), which that client would try to read as one JSON document.
 */
export function billing(opts: VercelClientOptions) {
	const base = opts.baseUrl ?? "https://api.vercel.com";
	const doFetch = opts.fetch ?? globalThis.fetch;
	return {
		/** `GET /v1/billing/charges`: the charges in the range, one record per service, project and day. Read-only. */
		async charges(range: VercelChargesRange): Promise<VercelCharge[]> {
			const url = new URL("/v1/billing/charges", base);
			url.searchParams.set("from", range.from);
			url.searchParams.set("to", range.to);
			if (opts.teamId) url.searchParams.set("teamId", opts.teamId);
			let res: Response;
			try {
				res = await doFetch(url, {
					headers: { authorization: `Bearer ${opts.token}`, accept: "application/jsonl" },
				});
			} catch (err) {
				throw new ProviderApiError(`Vercel GET /v1/billing/charges failed: ${(err as Error).message}`, 0);
			}
			const text = await res.text();
			if (!res.ok) throw new ProviderApiError(`Vercel GET /v1/billing/charges → ${res.status}`, res.status, text);
			return text
				.split("\n")
				.filter((line) => line.trim() !== "")
				.map((line) => JSON.parse(line) as VercelCharge);
		},
	};
}
