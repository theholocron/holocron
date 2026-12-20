/** One charge a provider billed for one service on one day. */
export interface UsageCharge {
	/** What was billed (`Build CPU Minutes`). */
	service: string;
	/** The day the charge belongs to, `YYYY-MM-DD`. */
	day: string;
	/** What it cost, in the report's currency. */
	cost: number;
}

/** The period a usage report covers: ISO timestamps. */
export interface UsageRange {
	since: string;
	until: string;
}

/** What a provider's `usage` returns: the charges in the range, as the provider billed them. */
export interface UsageData {
	/** The currency the costs are in (`USD`). */
	currency: string;
	charges: readonly UsageCharge[];
}

/**
 * A plugin's way to say what the provider costs (`holocron probe usage --<provider>`): the charges of a period, by
 * service and day. Read-only. It never returns or logs a token.
 */
export type ReadUsage = (range: UsageRange) => Promise<UsageData>;
