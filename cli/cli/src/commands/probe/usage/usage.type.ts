import type { UsageRange } from "../../../plugin/index.js";

/** What `holocron probe usage` reads from its arguments. */
export interface UsageArgs {
	range: UsageRange;
	/** `--json`: print one JSON document instead of the tables. */
	json: boolean;
}

/** One line of a summary: a service or a day, and what it cost. */
export interface UsageTotal {
	/** The service name or the `YYYY-MM-DD` day. */
	name: string;
	cost: number;
}

/** What a provider's charges add up to: by service, by day, and the total. */
export interface UsageSummary {
	total: number;
	/** The most expensive service first. */
	byService: UsageTotal[];
	/** The oldest day first. */
	byDay: UsageTotal[];
}
