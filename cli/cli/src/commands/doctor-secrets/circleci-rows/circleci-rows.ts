import { type CheckRow, declaredVsActual, describeError } from "@theholocron/kyber/ui";

import { CIRCLECI_SCOPE } from "../../../config/circleci-scope/index.js";
import { type RepoSecretsSync, resolvedEnvironment } from "../../../config/index.js";
import type { PluginLoader, Secrets, Vault } from "../../../plugin/index.js";
import { missingTokenReason } from "../../missing-token/index.js";

const ID = "circleci-secrets";
const TITLE = "circleci project variables exist";

const skip = (detail: string): CheckRow => ({ id: ID, title: TITLE, status: "skip", detail, problems: [] });

const fail = (detail: string, problems: string[] = []): CheckRow => ({
	id: ID,
	title: TITLE,
	status: "fail",
	detail,
	problems,
});

/**
 * Do the CircleCI project variables of the `scope: "circleci"` entries exist? Names only: CircleCI returns masked
 * values, so a stale value cannot be seen.
 *
 * Only a name the vault Environment holds a value for is looked for, because that is what `sync secrets` would write.
 * A token nobody has made yet is therefore a skipped row, with no call to CircleCI, so the scheduled run stays green.
 *
 * @param loader - Loads the CircleCI plugin's `secrets` capability by name.
 * @param entries - `repo.secrets.sync`.
 * @param vault - The `vault` provider, or why there is none.
 * @returns No row when no entry has the scope, else one.
 */
export async function circleciRows(
	loader: PluginLoader,
	entries: RepoSecretsSync[],
	vault: Vault | { why: string }
): Promise<CheckRow[]> {
	const circleci = entries.filter((entry) => entry.scope === CIRCLECI_SCOPE);
	if (circleci.length === 0) return [];
	if ("why" in vault) return [skip(vault.why)];
	if (!vault.readEnvironment)
		return [skip(`vault provider (${vault.providerName}) cannot list an environment's keys`)];

	const made = new Set<string>();
	const unmade = new Set<string>();
	for (const entry of circleci) {
		const environment = resolvedEnvironment(entry);
		let held: Record<string, string>;
		try {
			held = await vault.readEnvironment(environment);
		} catch (err) {
			return [
				skip(
					missingTokenReason(err) ?? `could not read vault environment ${environment}: ${describeError(err)}`
				),
			];
		}
		// The values are only asked whether they are blank, then dropped.
		// config validation: a circleci entry lists its keys
		for (const key of entry.keys!) (held[key]?.trim() ? made : unmade).add(key);
	}
	for (const key of made) unmade.delete(key);
	const note = unmade.size > 0 ? `; not in the vault environment yet: ${[...unmade].join(", ")}` : "";
	if (made.size === 0) return [skip(`nothing to look for${note}`)];

	try {
		const secrets = (await loader.loadNamedCapability("circleci", {}, "secrets")) as Secrets;
		const have = await secrets.listSecrets({ kind: "repo" });
		const problems = declaredVsActual(
			new Map([...made].map((name) => [name, true])),
			new Map(have.map((name) => [name, true])),
			{ noun: "variable", flagExtra: false }
		);
		if (problems.length > 0) {
			return [
				fail(
					`${problems.length} problem(s): run \`holocron sync secrets --env <layer> --to circleci\`${note}`,
					problems
				),
			];
		}
		return [
			{ id: ID, title: TITLE, status: "ok", detail: `${made.size} of ${made.size} exist${note}`, problems: [] },
		];
	} catch (err) {
		const noToken = missingTokenReason(err);
		return [noToken !== undefined ? skip(noToken) : fail(describeError(err))];
	}
}
