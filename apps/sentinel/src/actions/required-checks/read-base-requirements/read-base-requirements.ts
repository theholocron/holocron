import { aggregatePoster } from "@theholocron/astromech";
import { configRequiredContexts, requiredFromContexts } from "@theholocron/cli";

import { validateConfig as defaultValidateConfig } from "../../../utils/validate-config/index.js";
import type { ReadBaseRequirementsInput, ReadBaseRequirementsResult } from "./read-base-requirements.type.js";

/** How long a successful read is reused: the same as the aggregate's read of the same config, so a burst costs one. */
export const BASE_REQUIREMENTS_TTL_MS = 30 * 60_000;

const processCache = new Map<string, { at: number; value: ReadBaseRequirementsResult }>();

/**
 * What the repository's config **at the pull request's base branch** says, through `validateConfig` (so `.holocron/`
 * area files count): who posts the aggregate (`ci.aggregate`), and the config's own list of required checks, the one
 * `holocron setup` writes to the ruleset (`configRequiredContexts()`, DCO included). Read at the base so a pull request
 * cannot shrink its own gate; nothing it yields is written anywhere. Only a success is cached; a repo with no usable
 * config is a reason, not a throw.
 */
export async function readBaseRequirements(input: ReadBaseRequirementsInput): Promise<ReadBaseRequirementsResult> {
	const cache = input.cache ?? processCache;
	const now = input.now ?? Date.now();
	const key = `${input.repo}@${input.baseRef}`;
	const hit = cache.get(key);
	if (hit !== undefined && now - hit.at < BASE_REQUIREMENTS_TTL_MS) return hit.value;

	const validate = input.validateConfig ?? defaultValidateConfig;
	const validated = await validate({ client: input.client, repo: input.repo, ref: input.baseRef });
	if (validated.status !== "valid") {
		return {
			ok: false,
			reason: `${input.repo}@${input.baseRef} has no usable holocron config (${validated.status})`,
		};
	}
	const value: ReadBaseRequirementsResult = {
		ok: true,
		poster: aggregatePoster(validated.config),
		required: requiredFromContexts(configRequiredContexts(validated.config)),
	};
	cache.set(key, { at: now, value });
	return value;
}
