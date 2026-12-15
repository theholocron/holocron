import { join } from "node:path";

/** A path as a gitleaks `paths` regex: a folder (a trailing `/`) and all it holds, or exactly one file. */
function pathRegex(path: string): string {
	const escaped = path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	return path.endsWith("/") ? `^${escaped}` : `^${escaped}$`;
}

/**
 * The gitleaks config (TOML, for `GITLEAKS_CONFIG_TOML`) that makes a local `gitleaks dir` scan only what git would
 * contain: it extends the repo's own `.gitleaks.toml` (or gitleaks' default rules when there is none) and allowlists
 * every path git ignores. `dir` reads every file under the directory, so a built `.next/` is otherwise all findings
 * (#3292). Returns `undefined` when nothing is ignored, so the scan keeps its own config discovery.
 */
export function gitleaksScopeConfig(
	cwd: string,
	ignored: readonly string[],
	fileExists: (path: string) => boolean
): string | undefined {
	if (ignored.length === 0) return undefined;
	const repoConfig = join(cwd, ".gitleaks.toml");
	const extend = fileExists(repoConfig) ? `path = ${JSON.stringify(repoConfig)}` : "useDefault = true";
	const paths = ignored.map((p) => JSON.stringify(pathRegex(p))).join(",\n\t");
	return [
		"[extend]",
		extend,
		"",
		"[[allowlists]]",
		'description = "Ignored by git: not part of what a pull request contains"',
		`paths = [\n\t${paths},\n]`,
		"",
	].join("\n");
}
