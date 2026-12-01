import type { CheckRow } from "@theholocron/kyber/ui";

import type { TokenRotation } from "../../auth/index.js";
import { DEFAULT_TOKEN_ROTATION } from "../../token-rotation/index.js";

const DAY_MS = 86_400_000;

/**
 * The `doctor agent` row for how old the Service Account's token is. The token file holds no date, so its age is how
 * long ago the file was last changed: a proxy, because copying or restoring the file starts the count again and the real
 * creation date is in 1Password. The policy is the repository's default rotation (`DEFAULT_TOKEN_ROTATION`, 90 days,
 * warned 14 days ahead), so the row passes under day 76 and fails from there, naming how many days are left, and fails
 * once past 90. Only a count of days and a date are printed, never the token.
 *
 * @param modifiedAt - When the file was last changed, or `undefined` when the file system did not say.
 * @param now - The current time.
 * @param rotation - The policy; the repository default when left out.
 * @returns The row `agent-token-age`.
 */
export function agentTokenAgeRow(
	modifiedAt: Date | undefined,
	now: Date,
	rotation: Required<TokenRotation> = DEFAULT_TOKEN_ROTATION
): CheckRow {
	const title = "the Service Account token's age";
	if (!modifiedAt) {
		return {
			id: "agent-token-age",
			title,
			status: "skip",
			detail: "the file's modified time is not known, so its age cannot be told",
			problems: [],
		};
	}
	const age = Math.floor((now.getTime() - modifiedAt.getTime()) / DAY_MS);
	const since = modifiedAt.toISOString().slice(0, 10);
	const left = rotation.maxAgeDays - age;
	const proxy = `from the file's modified time, ${since}`;
	if (age > rotation.maxAgeDays) {
		return {
			id: "agent-token-age",
			title,
			status: "fail",
			detail: `${age} days old (${proxy}), over the ${rotation.maxAgeDays} days allowed`,
			problems: ["make a new Service Account, replace the token file, then delete the old account"],
		};
	}
	if (left < rotation.warnDays) {
		return {
			id: "agent-token-age",
			title,
			status: "fail",
			detail: `${age} days old (${proxy}), due for rotation in ${left} days (warns under ${rotation.warnDays})`,
			problems: ["make a new Service Account, replace the token file, then delete the old account"],
		};
	}
	return {
		id: "agent-token-age",
		title,
		status: "ok",
		detail: `${age} days old (${proxy}); rotate after ${rotation.maxAgeDays}`,
		problems: [],
	};
}
