import { CIRCLECI_SCOPE } from "../../../config/circleci-scope/index.js";
import type { RepoSecretsSync } from "../../../config/index.js";

/**
 * The names `repo.secrets.sync` sends to CircleCI from one vault environment: the `keys` of every `scope: "circleci"`
 * entry naming it, once each, in the order listed. Empty when none does. Config validation makes `keys` non-empty, and
 * an entry without them adds nothing here, so no caller can read "no list" as "every key".
 *
 * @param entries - `repo.secrets.sync`, if the config has it.
 * @param environmentId - The vault environment being synced.
 */
export function circleciKeys(entries: RepoSecretsSync[] | undefined, environmentId: string): string[] {
	return [
		...new Set(
			(entries ?? [])
				.filter((entry) => entry.environment === environmentId && entry.scope === CIRCLECI_SCOPE)
				.flatMap((entry) => entry.keys ?? [])
		),
	];
}
