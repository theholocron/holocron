import { join } from "node:path";

/** A path as a regex over `attributes["path"]`: a folder (a trailing `/`) and all it holds, or exactly one file. */
function pathRegex(path: string): string {
	const escaped = path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	return path.endsWith("/") ? `^(\\./)?${escaped}` : `^(\\./)?${escaped}$`;
}

/**
 * The betterleaks config (TOML, for `BETTERLEAKS_CONFIG_TOML`) that makes a local `betterleaks fs` scan use the repo's
 * own `betterleaks.toml` (betterleaks never finds it by itself) and skip every path git ignores. `fs` reads every file
 * under the directory, so a built `.next/` is otherwise all findings (#3292). Global `prefilter` expressions add up
 * across `[extend]`, so the skip does not replace the repo's own. Returns `undefined` when there is neither a repo
 * config nor an ignored path, so the scan keeps the built-in rules.
 */
export function betterleaksScopeConfig(
	cwd: string,
	ignored: readonly string[],
	fileExists: (path: string) => boolean
): string | undefined {
	const repoConfig = join(cwd, "betterleaks.toml");
	const hasRepoConfig = fileExists(repoConfig);
	// A backtick would end the raw string below; no real path holds one worth scanning around.
	const paths = ignored.filter((p) => !p.includes("`")).map((p) => `\`${pathRegex(p)}\``);
	if (!hasRepoConfig && paths.length === 0) return undefined;
	// `prefilter` is a top-level key: after the `[extend]` header TOML reads it as `extend.prefilter`, which betterleaks
	// 2.0.2 rejects in strict mode (#3316). So it comes first.
	const lines: string[] = [];
	if (paths.length > 0) {
		lines.push(`prefilter = '''matchesAny(attributes["path"], [\n\t${paths.join(",\n\t")},\n])'''`, "");
	}
	lines.push("[extend]", hasRepoConfig ? `path = ${JSON.stringify(repoConfig)}` : "useDefault = true", "");
	return lines.join("\n");
}
