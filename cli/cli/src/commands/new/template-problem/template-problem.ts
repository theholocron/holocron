import type { GhRunner } from "../new.type.js";

/**
 * What stops `gh repo create --template <repo>` from working: the repository cannot be read, or it is not flagged as
 * a template repository (GitHub refuses it otherwise). `undefined` when `repo` is a template.
 */
export function templateProblem(gh: GhRunner, repo: string): string | undefined {
	const view = gh(["repo", "view", repo, "--json", "isTemplate", "--jq", ".isTemplate"]);
	if (view.status !== 0) {
		return `Could not read the template repository ${repo}. Check the name and that this \`gh\` login can see it.`;
	}
	if (view.stdout.trim() !== "true") {
		return `${repo} is not flagged as a template repository. Turn it on with \`gh repo edit ${repo} --template\`, then try again.`;
	}
	return undefined;
}
