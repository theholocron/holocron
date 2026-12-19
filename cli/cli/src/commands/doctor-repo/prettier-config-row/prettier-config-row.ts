import { existsSync } from "node:fs";
import { join } from "node:path";

import type { CheckRow } from "@theholocron/kyber/ui";

import type { RepoPrettier } from "../../../config/index.js";
import { detectPrettierConfig, PRETTIER_PACKAGE } from "../../prettier-config/index.js";

const base = { id: "repo-prettier-config", title: "Prettier config extends the shared one" };

/**
 * The `repo-prettier-config` row of `doctor repo` (#3335): Holocron's Prettier config decides, so a config that does not
 * name `@theholocron/prettier-config` is reported. It is a warning, not a failure (the row stays `ok` and its detail
 * starts with `warning:`): an override is allowed when the repo says why in `repo.prettier.reason`, which the row shows.
 * Local only, no provider; a checkout with no `package.json` has no row.
 */
export async function prettierConfigRow(
	repoRoot: string,
	prettier: RepoPrettier | undefined
): Promise<CheckRow | undefined> {
	if (!existsSync(join(repoRoot, "package.json"))) return undefined;
	const found = await detectPrettierConfig(repoRoot);
	const reason = prettier?.reason;
	const row = (detail: string): CheckRow => ({ ...base, status: "ok", detail, problems: [] });
	if (!found.found) {
		return row(`warning: no Prettier config; \`holocron setup\` or \`holocron sync\` adds "${PRETTIER_PACKAGE}"`);
	}
	if (found.extendsHolocron) {
		return row(`${found.source} uses ${PRETTIER_PACKAGE}${reason ? ` (overridden: ${reason})` : ""}`);
	}
	return row(
		reason
			? `${found.source} does not use ${PRETTIER_PACKAGE}; reason: ${reason}`
			: `warning: ${found.source} does not use ${PRETTIER_PACKAGE}; extend it, or record why in \`repo.prettier.reason\``
	);
}
