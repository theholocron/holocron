import { requiredFromContexts, RULESET_NAME } from "@theholocron/cli";

import { describeFailure } from "../../ci-aggregate/describe-failure/index.js";
import type { ReadRulesetRequiredInput, ReadRulesetRequiredResult } from "./read-ruleset-required.type.js";

/**
 * How long a read is reused, a refusal included. A ruleset changes rarely and a refusal would otherwise cost two calls
 * for every finished check of a push, so the list a merged change to the ruleset takes is a few minutes late at most.
 */
export const RULESET_REQUIRED_TTL_MS = 5 * 60_000;

const processCache = new Map<string, { at: number; value: ReadRulesetRequiredResult }>();

/**
 * The checks the repository's live ruleset (`holocron-default-branch`, as `holocron doctor repo` finds it) requires,
 * the real gate, in the `{ expected, statuses }` form the verdict reads. Whether the App may read rulesets is
 * unverified, so a refusal, a missing or inactive ruleset and one that requires no check are each a `why`, never a
 * throw: the caller falls back to the config's list. Two calls on a cold read, none on a warm one.
 */
export async function readRulesetRequired(input: ReadRulesetRequiredInput): Promise<ReadRulesetRequiredResult> {
	const cache = input.cache ?? processCache;
	const now = input.now ?? Date.now();
	const hit = cache.get(input.repo);
	if (hit !== undefined && now - hit.at < RULESET_REQUIRED_TTL_MS) return hit.value;

	const value = await read(input);
	cache.set(input.repo, { at: now, value });
	return value;
}

async function read({ client, repo }: ReadRulesetRequiredInput): Promise<ReadRulesetRequiredResult> {
	try {
		const found = (await client.rulesets.listRulesets(repo)).find(
			(r) => r.name === RULESET_NAME && r.enforcement === "active"
		);
		if (!found) return { ok: false, why: `no active ruleset ${RULESET_NAME}` };
		const rule = (await client.rulesets.getRuleset(repo, found.id)).rules?.find(
			(r) => r.type === "required_status_checks"
		);
		const entries = rule?.parameters?.["required_status_checks"];
		const contexts = Array.isArray(entries)
			? (entries as Array<{ context?: unknown }>).map((entry) => String(entry.context))
			: [];
		if (contexts.length === 0) return { ok: false, why: `ruleset ${RULESET_NAME} requires no checks` };
		return { ok: true, required: requiredFromContexts(contexts) };
	} catch (err) {
		return { ok: false, why: `could not read the ruleset: ${describeFailure(err)}` };
	}
}
