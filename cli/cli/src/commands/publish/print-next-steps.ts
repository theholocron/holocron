import type { EnvLookup } from "@theholocron/env-utils/lookup";

import type { PublishPrint } from "./publish.type.js";
import type { RepoIdentity } from "./resolve-repo-identity.type.js";

export function printNextSteps(
	print: PublishPrint,
	env: EnvLookup,
	packageNames: readonly string[],
	identity: RepoIdentity,
	workflowFile: string,
	/** True when `HOLOCRON_NPM_TOKEN` (or `NPM_TOKEN`) was resolved from any source, not only the environment. */
	npmTokenUsed = false
): void {
	print("");
	print("→ next: configure Trusted Publisher for each package on npm:");
	print("    Publisher: GitHub Actions");
	print("    Label: Holocron Release");
	print(`    Organization: ${identity.owner}`);
	print(`    Repository: ${identity.repo}`);
	print(`    Workflow filename: ${workflowFile}`);
	print("  or let the CLI register it on every package that has none (needs an npm session):");
	print(`    holocron publish package --sync-trust ${workflowFile} ${workflowFile}`);
	print("");
	print("→ packages to be published:");
	for (const name of packageNames) {
		print(`    https://www.npmjs.com/package/${name}/access`);
	}

	if (npmTokenUsed || env.get("NPM_TOKEN") || env.get("HOLOCRON_NPM_TOKEN")) {
		print("");
		print(
			"→ cleanup: the npm token was used. It is short-lived (a short expiry); revoke it now if it has not run out"
		);
		print("  (no API for self-revoke; UI-only):");
		print("    https://www.npmjs.com/settings/~/tokens");
	}
}
