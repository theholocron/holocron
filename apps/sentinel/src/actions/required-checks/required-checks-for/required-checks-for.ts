import { readAggregatePoster } from "../../ci-aggregate/index.js";
import { isRequiredCheck } from "../is-required-check/index.js";
import { readBaseRequirements } from "../read-base-requirements/index.js";
import { readRulesetRequired } from "../read-ruleset-required/index.js";
import type { RequiredChecksFor } from "../required-checks.type.js";
import type { RequiredChecksForInput } from "./required-checks-for.type.js";

/** The required checks gating a commit with no aggregate (#2757), or why Sentinel does nothing: base config, list, head config. */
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
