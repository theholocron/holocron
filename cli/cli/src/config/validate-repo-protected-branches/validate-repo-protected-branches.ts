import { ConfigError } from "@theholocron/kyber/config";

/** Characters git refuses in a branch name, plus the wildcards a ruleset pattern would read (`*`, `?`, `[`). */
const FORBIDDEN = /[\s~^:?*[\]\\]/;

/** The reason `name` cannot be a plain branch name, or `undefined` when it can. */
function refusal(name: string): string | undefined {
	if (name.startsWith("refs/") || name.startsWith("~"))
		return "give the branch's name, not a ref or a ruleset keyword";
	if (FORBIDDEN.test(name)) return "it has a space, a wildcard or a character git refuses in a branch name";
	if (name.startsWith("/") || name.endsWith("/") || name.endsWith(".") || name.endsWith(".lock")) {
		return "git does not allow that branch name";
	}
	if (name.startsWith("-") || name.includes("..") || name.includes("//") || name.includes("@{")) {
		return "git does not allow that branch name";
	}
	return undefined;
}

/**
 * Checks `repo.protectedBranches` when the config loads (#2894, spec `tech-protected-branches`): a list of plain branch
 * names, each once (git branch names are case-sensitive, so `Alpha` and `alpha` are two), none a wildcard, a ref
 * (`refs/heads/...`), a ruleset keyword (`~DEFAULT_BRANCH`) or the default branch itself, which its own ruleset already covers.
 *
 * @param branches - `repo.protectedBranches`, if the config has it.
 * @param defaultBranch - `repo.defaultBranch`, when the config names one.
 * @throws {ConfigError} Naming the path of the first problem found.
 */
export function validateRepoProtectedBranches(branches: readonly string[] | undefined, defaultBranch?: string): void {
	if (branches === undefined) return;
	const list: unknown = branches;
	if (!Array.isArray(list)) throw new ConfigError("`repo.protectedBranches` must be a list of branch names");
	const seen = new Set<string>();
	(list as unknown[]).forEach((entry, index) => {
		const at = `\`repo.protectedBranches[${index}]\``;
		if (typeof entry !== "string" || entry === "") throw new ConfigError(`${at} must be a branch name`);
		const why = refusal(entry);
		if (why !== undefined)
			throw new ConfigError(`${at}: ${JSON.stringify(entry)} is not a plain branch name (${why})`);
		if (entry === defaultBranch) {
			throw new ConfigError(`${at}: ${JSON.stringify(entry)} is the default branch, which is always protected`);
		}
		if (seen.has(entry)) throw new ConfigError(`${at}: ${JSON.stringify(entry)} is listed twice`);
		seen.add(entry);
	});
}
