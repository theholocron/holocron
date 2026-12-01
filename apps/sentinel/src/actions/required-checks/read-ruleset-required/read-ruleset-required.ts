import { requiredFromContexts, RULESET_NAME } from "@theholocron/cli";

import { describeFailure } from "../../ci-aggregate/describe-failure/index.js";
import type { ReadRulesetRequiredInput, ReadRulesetRequiredResult } from "./read-ruleset-required.type.js";

/** How long a read is reused, a refusal included. */
export const RULESET_REQUIRED_TTL_MS = 5 * 60_000;

const processCache = new Map<string, { at: number; value: ReadRulesetRequiredResult }>();

/** The live ruleset's required checks; a refusal or an empty ruleset is a `why` (the App's access is unverified). */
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
