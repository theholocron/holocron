import { aggregatePoster } from "@theholocron/astromech";
import { configRequiredContexts, requiredFromContexts } from "@theholocron/cli";

import { validateConfig as defaultValidateConfig } from "../../../utils/validate-config/index.js";
import type { ReadBaseRequirementsInput, ReadBaseRequirementsResult } from "./read-base-requirements.type.js";

/** How long a successful read is reused (as the aggregate's read of the same config). */
export const BASE_REQUIREMENTS_TTL_MS = 30 * 60_000;

const processCache = new Map<string, { at: number; value: ReadBaseRequirementsResult }>();

/** The poster and the config's list of required checks at the base ref (a pull request cannot shrink its gate). */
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
