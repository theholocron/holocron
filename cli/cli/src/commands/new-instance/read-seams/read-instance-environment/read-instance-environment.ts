import { errorMessage } from "@theholocron/misc-utils";

import type { Vault } from "../../../../plugin/index.js";
import type { EnvironmentRead } from "../../run-new-instance/run-new-instance.type.js";

/**
 * How 1Password words an Environment that does not exist ("environment couldn't be found", the phrase its plugin's own
 * `credentials` reader keys on). The vault capability has no typed "not found" (a failed `op` call is a `ProviderApiError`
 * with status 0 and the stderr in its message), so this is the only way to tell a missing Environment from one that cannot
 * be read, and any other wording is `unreadable` with the reason. Not verified against a real vault.
 */
const MISSING = /couldn.?t be found|could not be found/i;

/**
 * An Environment's entries, read in memory through the vault: for each name whether it is blank and whether the vault
 * conceals it, and the value only for a name in `valuesFor` and only when it is not concealed (a `copy` reads the visible
 * values of `prod`, never a secret). Never throws, and no value is printed, logged or put in a reason.
 *
 * @param input.vault - The loaded vault provider, or `undefined` when none is configured.
 * @param input.environment - The Environment's name.
 * @param input.valuesFor - The names whose value is wanted.
 */
export async function readInstanceEnvironment(input: {
	vault: Vault | undefined;
	environment: string;
	valuesFor?: readonly string[];
}): Promise<EnvironmentRead> {
	const { vault, environment } = input;
	if (!vault) return { status: "unreadable", reason: "no vault provider is configured" };
	if (!vault.readEnvironmentEntries) {
		return {
			status: "unreadable",
			reason: `${vault.providerName} cannot tell a concealed value from a visible one`,
		};
	}
	const wanted = new Set(input.valuesFor);
	try {
		const entries: Record<string, { blank: boolean; concealed: boolean; value?: string }> = {};
		for (const entry of await vault.readEnvironmentEntries(environment)) {
			entries[entry.name] = {
				blank: entry.value === "",
				concealed: entry.concealed,
				...(wanted.has(entry.name) && !entry.concealed ? { value: entry.value } : {}),
			};
		}
		return { status: "ok", entries };
	} catch (err) {
		const reason = errorMessage(err);
		return MISSING.test(reason) ? { status: "missing" } : { status: "unreadable", reason };
	}
}
