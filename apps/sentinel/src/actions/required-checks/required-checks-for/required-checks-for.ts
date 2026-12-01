import { readAggregatePoster } from "../../ci-aggregate/index.js";
import { isRequiredCheck } from "../is-required-check/index.js";
import { readBaseRequirements } from "../read-base-requirements/index.js";
import { readRulesetRequired } from "../read-ruleset-required/index.js";
import type { RequiredChecksFor } from "../required-checks.type.js";
import type { RequiredChecksForInput } from "./required-checks-for.type.js";

/**
 * Whether a pull request's commit is gated by required checks with no `ci / Required checks` aggregate, and by which
 * ones (spec `tech-checks-without-aggregate`, decisions 2 and 4). In order, cheapest first:
 *
 * 1. The config at the **base** branch (cached 30 minutes): unreadable is `skipped` and `unreadable`; a poster other than
 *    `none` is `skipped`, so a repo that keeps its aggregate goes no further.
 * 2. The list: the live ruleset's required checks when the App may read it (cached 5 minutes), else the config's list at
 *    the base. An empty list is `skipped` (unknown is never green). With a `name`, a check that is not on the list ends
 *    here.
 * 3. The config at the **head** commit (cached 5 minutes) must say `none` too. One that cannot be read is `skipped` and
 *    `unreadable`: Sentinel does nothing and says so, it does not assume `actions` (decision 4).
 *
 * The head is never read for the list, so a pull request cannot shrink its own gate. Never throws for a refusal; a thrown
 * read is the caller's `fail`.
 */
export async function requiredChecksFor(input: RequiredChecksForInput): Promise<RequiredChecksFor> {
	const { client, repo, baseRef, sha, now } = input;
	const base = await (input.readBase ?? readBaseRequirements)({ client, repo, baseRef, now });
	if (!base.ok) return { status: "skipped", reason: base.reason, unreadable: true };
	if (base.poster !== "none") return { status: "skipped", reason: `${repo} posts an aggregate (${base.poster})` };

	const ruleset = await (input.readRuleset ?? readRulesetRequired)({ client, repo, now });
	const gated = ruleset.ok
		? ({ required: ruleset.required, from: "ruleset" } as const)
		: ({ required: base.required, from: "config", why: ruleset.why } as const);
	if (gated.required.expected.length === 0 && gated.required.statuses.length === 0) {
		return { status: "skipped", reason: `no required checks are known for ${repo}` };
	}
	if (input.name !== undefined && !isRequiredCheck(input.name, gated.required)) {
		return { status: "skipped", reason: `${input.name} is not a required check` };
	}

	const head = await (input.readPoster ?? readAggregatePoster)({ client, repo, sha, now });
	if (head.reason !== undefined) return { status: "skipped", reason: head.reason, unreadable: true };
	if (head.poster !== "none")
		return { status: "skipped", reason: `${sha.slice(0, 7)} declares an aggregate (${head.poster})` };
	return { status: "required", ...gated };
}
