import { ConfigError } from "@theholocron/kyber/config";

import type { RepoSecretGrant } from "../config/index.js";

/** What a secret's name may be: an environment variable name, as GitHub accepts it. */
const SECRET_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;

/**
 * Check `repo.secrets.grant` (#3093, #3096): the organization secrets this repository must be able to read although
 * another repository's sync writes them. The value must be a list of `{ org, keys }` objects with nothing else on them;
 * `org` is one organization's name (no `/`, no spaces) and appears once in the list; `keys` is a non-empty list of
 * secret names (letters, digits and `_`, not starting with a digit), none given twice whatever the case, because GitHub
 * treats the names as case-insensitive. A bad entry is a `ConfigError` naming its path, so a typo fails at load and not
 * as a skipped or failed row of `setup` after the repository exists.
 *
 * @param grants - `repo.secrets.grant`, if the config has it.
 * @throws {ConfigError} Naming the first problem found.
 */
export function validateSecretsGrant(grants: RepoSecretGrant[] | undefined): void {
	if (grants === undefined) return;
	if (!Array.isArray(grants)) throw new ConfigError("`repo.secrets.grant` must be a list of { org, keys } entries");
	const orgs = new Set<string>();
	grants.forEach((entry: unknown, i) => {
		const label = `\`repo.secrets.grant[${i}]\``;
		if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
			throw new ConfigError(`${label} must be an object with \`org\` and \`keys\``);
		}
		const { org, keys, ...rest } = entry as Record<string, unknown>;
		const extra = Object.keys(rest)[0];
		if (extra !== undefined)
			throw new ConfigError(`${label} has no \`${extra}\`: it takes only \`org\` and \`keys\``);
		if (typeof org !== "string" || !/^[^/\s]+$/.test(org)) {
			throw new ConfigError(`${label} needs \`org\`, the organization's name (no \`/\`, no spaces)`);
		}
		if (orgs.has(org.toLowerCase())) {
			throw new ConfigError(
				`${label} names the organization ${JSON.stringify(org)} again: list its keys in one entry`
			);
		}
		orgs.add(org.toLowerCase());
		if (!Array.isArray(keys) || keys.length === 0) {
			throw new ConfigError(`${label} needs \`keys\`, a non-empty list of secret names`);
		}
		const seen = new Set<string>();
		for (const key of keys as unknown[]) {
			if (typeof key !== "string" || !SECRET_NAME.test(key)) {
				throw new ConfigError(
					`${label} lists ${JSON.stringify(key)}: a secret name is letters, digits and \`_\`, and does not start with a digit`
				);
			}
			if (seen.has(key.toUpperCase())) {
				throw new ConfigError(`${label} lists ${JSON.stringify(key)} twice (secret names ignore case)`);
			}
			seen.add(key.toUpperCase());
		}
	});
}
