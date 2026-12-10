import { ConfigError } from "@theholocron/kyber/config";

/** What a secret's name may be: an environment variable name, as GitHub accepts it. */
const SECRET_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;

/**
 * Check `repo.secrets.expires` (#3185): the day each named token stops working, for a provider that reports no expiry
 * itself. The value must be an object of secret name to a real calendar day written `YYYY-MM-DD`. A bad entry is a
 * `ConfigError` naming its path, so a mistyped date fails at load and not by never warning.
 *
 * @param expires - `repo.secrets.expires`, if the config has it.
 * @throws {ConfigError} Naming the first problem found.
 */
export function validateSecretsExpires(expires: unknown): void {
	if (expires === undefined) return;
	if (typeof expires !== "object" || expires === null || Array.isArray(expires)) {
		throw new ConfigError("`repo.secrets.expires` must be an object of secret name to a `YYYY-MM-DD` date");
	}
	for (const [name, date] of Object.entries(expires)) {
		const label = `\`repo.secrets.expires.${name}\``;
		if (!SECRET_NAME.test(name)) {
			throw new ConfigError(
				`${label} is not a secret name: letters, digits and \`_\`, not starting with a digit`
			);
		}
		if (!isDay(date)) {
			throw new ConfigError(`${label} must be a real day written \`YYYY-MM-DD\`, not ${JSON.stringify(date)}`);
		}
	}
}

/** A day that exists, written `YYYY-MM-DD`: `2027-02-30` parses and then reads back as another day, so it is not one. */
function isDay(value: unknown): value is string {
	if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const at = Date.parse(value);
	return !Number.isNaN(at) && new Date(at).toISOString().startsWith(value);
}
