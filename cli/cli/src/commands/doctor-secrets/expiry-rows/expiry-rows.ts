import type { CheckRow } from "@theholocron/kyber/ui";

import { describeExpiry } from "../token-expiry/index.js";

/**
 * One row per date in `repo.secrets.expires` (#3185): a failure inside the same warning window as an expiry a provider
 * reports, and after the day, and the days left otherwise. The row depends on the date alone: no value is read.
 *
 * @param expires - The declared dates, already validated at load.
 * @param now - The moment to count from.
 */
export function expiryRows(expires: Record<string, string> | undefined, now: Date): CheckRow[] {
	return Object.entries(expires ?? {}).map(([name, date]) => {
		// A validated `YYYY-MM-DD` day always parses, so there is always a description.
		const expiry = describeExpiry(date, now)!;
		const detail = `${expiry.text} (declared: ${date})`;
		return {
			id: `expiry:${name}`,
			title: `expiry ${name}`,
			status: expiry.soon ? "fail" : "ok",
			detail,
			problems: expiry.soon ? [`${expiry.text}: renew it, then change the date in \`repo.secrets.expires\``] : [],
		};
	});
}
