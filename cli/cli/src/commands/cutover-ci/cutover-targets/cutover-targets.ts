/**
 * What cutting over to a given `ci` provider needs from the repo's config and what its run is started with. A provider
 * with nothing special to say needs no entry: it is started on the branch alone. Adding one is a line in `RULES`; the
 * command does not change.
 */

import type { LoadedConfig } from "../../../config/index.js";
import type { CutoverRule, CutoverTarget } from "./cutover-targets.type.js";

/** The pipeline parameter the generated CircleCI config gates its workflow on. */
const CUTOVER_PARAMETER = "holocron_cutover";

/** CircleCI: the repo must have opted in to the fallback (`ci.circleci`), and the pipeline sets the cutover parameter. */
const circleci: CutoverRule = (loaded) => {
	const settings = loaded.resolved.ci?.circleci;
	if (settings === undefined) {
		return {
			problem:
				"`ci.circleci` is not set in holocron.config.ts, so this repo has no CircleCI fallback to cut over to (it is opt-in: add `ci: { circleci: {} }`, then `holocron sync`)",
		};
	}
	const mode = settings.mode ?? "fallback";
	const details = {
		fallback: `every job waits for the ${CUTOVER_PARAMETER} parameter`,
		"side-by-side": `the cutover workflow waits for the ${CUTOVER_PARAMETER} parameter, ignores the shadow switch and posts the required checks`,
		primary: "its workflow is not gated, so a pipeline of any kind runs it",
	};
	return {
		detail: `ci.circleci is set, mode ${mode}: ${details[mode]}`,
		parameters: { [CUTOVER_PARAMETER]: true },
	};
};

const RULES = new Map<string, CutoverRule>([["circleci", circleci]]);

/** The cutover rules of `provider` applied to the config. */
export function cutoverTarget(provider: string, loaded: LoadedConfig): CutoverTarget {
	const rule = RULES.get(provider);
	return rule ? rule(loaded) : { detail: `${provider} needs no settings in holocron.config.ts`, parameters: {} };
}
