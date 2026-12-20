import type { UsageData } from "../../../plugin/index.js";
import type { UsageSummary, UsageTotal } from "./usage.type.js";

/** Floating-point sums of cents drift in the far decimals; six places is far below any bill. */
const round = (n: number): number => Math.round(n * 1e6) / 1e6;

function group(data: UsageData, key: (c: UsageData["charges"][number]) => string): UsageTotal[] {
	const sums = new Map<string, number>();
	for (const charge of data.charges) sums.set(key(charge), (sums.get(key(charge)) ?? 0) + charge.cost);
	return [...sums].map(([name, cost]) => ({ name, cost: round(cost) }));
}

/** Adds the charges up by service (dearest first), by day (oldest first) and in all. */
export function summarizeUsage(data: UsageData): UsageSummary {
	return {
		total: round(data.charges.reduce((sum, c) => sum + c.cost, 0)),
		byService: group(data, (c) => c.service).sort((a, b) => b.cost - a.cost || a.name.localeCompare(b.name)),
		byDay: group(data, (c) => c.day).sort((a, b) => a.name.localeCompare(b.name)),
	};
}
