import type { LoadedConfig } from "../../config/index.js";
import { type AuthImporter, defaultImporter, type PluginToken } from "../auth/index.js";
import { tokenExpectations } from "../token-expectations/index.js";
import { unusedToken } from "../unused-token/index.js";
import { configuredPackages } from "./configured-packages.js";
import type { ExpectedToken } from "./doctor-secrets.type.js";

/** Whether the credentials Environments (`local`, `dev`) need not hold the token: it is `optional`, or declares only other layers. */
function optionalHere(token: PluginToken): boolean {
	if (token.optional === true) return true;
	return (
		token.expect !== undefined && !tokenExpectations([token]).some((e) => e.layer === "local" || e.layer === "dev")
	);
}

/**
 * The `envName` of every token the configured plugins list (their `tokens` export), once each, in plain code-unit order
 * so the output is the same on every machine. A token that declares only other layers than `local` and `dev` (`expect.layers`, a ci-only token) is `optional` here. A name any plugin needs is not `optional`, even if another plugin lists
 * it as optional. A token `doctor.unusedTokens` names carries its `unused` reason. A plugin that cannot be loaded lists none.
 *
 * @param input - The loaded config and, for a test, the importer that loads a plugin package.
 */
export async function expectedTokens(input: {
	loaded: Pick<LoadedConfig, "resolved">;
	importer?: AuthImporter;
}): Promise<ExpectedToken[]> {
	const importer = input.importer ?? defaultImporter;
	const optionalOnly = new Map<string, boolean>();
	for (const pkg of configuredPackages(input)) {
		try {
			for (const token of (await importer(pkg)).tokens ?? []) {
				optionalOnly.set(token.envName, (optionalOnly.get(token.envName) ?? true) && optionalHere(token));
			}
		} catch {
			// A plugin that cannot be loaded lists none.
		}
	}
	return [...optionalOnly.keys()].sort().map((name) => {
		const unused = unusedToken(input.loaded.resolved.doctor, name);
		return {
			name,
			optional: optionalOnly.get(name) === true,
			// `doctor.unusedTokens`: shown as a skipped row with the reason, never missing, never counted.
			...(unused?.whole ? { unused: unused.reason } : {}),
		};
	});
}
