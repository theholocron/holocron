import type { GhRunner } from "../new.type.js";

/**
 * What stops `gh` from creating a repository, in words a person can act on: not installed, or not logged in. A
 * logged-out `gh` would otherwise fail inside `gh repo create` with a message that names neither. `undefined` when `gh`
 * is ready.
 */
export function ghProblem(gh: GhRunner): string | undefined {
	const version = gh(["--version"]);
	if (version.error != null || version.status !== 0) {
		return "`gh` CLI is not installed or not on PATH. Install it from https://cli.github.com";
	}
	const auth = gh(["auth", "status"]);
	if (auth.status !== 0) {
		return "`gh` is not logged in to GitHub. Run `gh auth login`, then try again.";
	}
	return undefined;
}
