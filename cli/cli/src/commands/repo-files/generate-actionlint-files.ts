import type { GeneratedRepoFile, RepoFileEntry } from "./repo-files.type.js";

/** Where actionlint reads its settings. */
export const ACTIONLINT_CONFIG_PATH = ".github/actionlint.yaml";

/** The key a low-trust caller carries (`withCacheMode()` in astromech, #1242), at the job's indent. */
const CACHE_MODE_KEY = /^ {4}cache-mode:/m;

/**
 * The actionlint settings that let a caller carry `cache-mode: read`. GitHub accepts the key; the bundled actionlint
 * does not (#1954), so `lint:code` fails on `unexpected key "cache-mode"` in a repo with no such file (#3006). Drop this
 * file, and `generateActionlintFiles()`, when the bundled actionlint knows the key.
 */
export const ACTIONLINT_CONFIG = [
	"paths:",
	"  .github/workflows/**/*.{yml,yaml}:",
	"    ignore:",
	`      - 'unexpected key "cache-mode" for "(job|workflow)" section'`,
	"",
].join("\n");

/**
 * `.github/actionlint.yaml`, written only when one of the generated callers carries `cache-mode:`; a repo whose callers
 * do not has nothing for actionlint to reject, so nothing is written.
 */
export function generateActionlintFiles(workflows: readonly RepoFileEntry[]): GeneratedRepoFile[] {
	const needed = workflows.some((entry) => entry.kind === "file" && CACHE_MODE_KEY.test(entry.content));
	if (!needed) return [];
	const step = `write ${ACTIONLINT_CONFIG_PATH}`;
	return [{ kind: "file", path: ACTIONLINT_CONFIG_PATH, content: ACTIONLINT_CONFIG, step, syncStep: step }];
}
