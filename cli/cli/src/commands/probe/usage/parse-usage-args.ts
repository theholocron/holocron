import type { UsageArgs } from "./usage.type.js";

const DAY_MS = 86_400_000;
export const DEFAULT_SINCE_DAYS = 30;

/** Turns `--since` (`YYYY-MM-DD` or `<n>d`) into an ISO timestamp, or throws with what was expected. */
function resolveSince(value: string | undefined, now: Date): string {
	if (value === undefined) return new Date(now.getTime() - DEFAULT_SINCE_DAYS * DAY_MS).toISOString();
	const days = /^(\d+)d$/.exec(value);
	if (days) return new Date(now.getTime() - Number(days[1]) * DAY_MS).toISOString();
	const parsed = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00Z`) : undefined;
	if (parsed && !Number.isNaN(parsed.getTime())) return parsed.toISOString();
	throw new Error(`--since takes a date (2026-11-01) or a number of days (30d), not "${value}"`);
}

/**
 * Reads `--since <date|Nd>` (default 30 days) and `--json` from the words after the probe name. The period always
 * ends at `now`.
 */
export function parseUsageArgs(args: readonly string[], now: Date): UsageArgs {
	let since: string | undefined;
	let json = false;
	for (let i = 0; i < args.length; i++) {
		const word = args[i];
		if (word === "--json") json = true;
		else if (word === "--since") {
			since = args[++i];
			if (since === undefined)
				throw new Error("--since needs a value: a date (2026-11-01) or a number of days (30d)");
		} else throw new Error(`unknown option "${word}"; usage takes --since and --json`);
	}
	const range = { since: resolveSince(since, now), until: now.toISOString() };
	if (range.since >= range.until) throw new Error("--since must be before now");
	return { range, json };
}
