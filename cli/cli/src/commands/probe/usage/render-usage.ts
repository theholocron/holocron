import { style } from "@theholocron/kyber/ui";

import type { UsageSummary, UsageTotal } from "./usage.type.js";

function table(title: string, rows: readonly UsageTotal[], currency: string): string[] {
	const width = Math.max(0, ...rows.map((r) => r.name.length));
	return [
		style.header(title),
		...rows.map((r) => `  ${r.name.padEnd(width)}  ${r.cost.toFixed(2).padStart(10)} ${currency}`),
		"",
	];
}

/** The tables `probe usage` prints: by service, by day, then the total. */
export function renderUsage(provider: string, currency: string, summary: UsageSummary): string[] {
	return [
		...table(`${provider} by service`, summary.byService, currency),
		...table(`${provider} by day`, summary.byDay, currency),
		`  total  ${summary.total.toFixed(2)} ${currency}`,
	];
}
