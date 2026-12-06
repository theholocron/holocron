import type { CloneRepoInput } from "./clone-repo.type.js";

/** The variable the credential helper reads the token from. It lives in the child's environment only. */
const TOKEN_VARIABLE = "HOLOCRON_CLONE_TOKEN";

/** A shell function git runs as a credential helper: it answers with the user name and the token from the environment. */
const HELPER = `!f() { echo username=x-access-token; echo "password=$${TOKEN_VARIABLE}"; }; f`;

/**
 * Clones the new repository over HTTPS with the token and leaves no trace of it. The token is in the child's
 * environment (`HOLOCRON_CLONE_TOKEN`) and a credential helper, set through `GIT_CONFIG_*` so it is never written to the
 * clone's `.git/config`, hands it to git: it is not in the URL, the arguments or a file. The URL is cleaned of any
 * credentials first and, after the clone, `origin` is set to that plain URL again. A clone with no commit is an error
 * (#3064): a repository cloned before the template was copied into it would be renamed and synced as nothing.
 */
export function cloneRepo(input: CloneRepoInput): void {
	const url = new URL(input.cloneUrl);
	url.username = "";
	url.password = "";
	const plainUrl = url.toString();
	input.exec("git", ["clone", plainUrl, input.repoDir], {
		cwd: input.cwd,
		stdio: "inherit",
		cleanEnv: true,
		env: {
			[TOKEN_VARIABLE]: input.token,
			GIT_TERMINAL_PROMPT: "0",
			// The first entry empties the helper list (a helper of the person's own), the second is ours.
			GIT_CONFIG_COUNT: "2",
			GIT_CONFIG_KEY_0: "credential.helper",
			GIT_CONFIG_VALUE_0: "",
			GIT_CONFIG_KEY_1: "credential.helper",
			GIT_CONFIG_VALUE_1: HELPER,
		},
	});
	input.exec("git", ["remote", "set-url", "origin", plainUrl], { cwd: input.repoDir, stdio: "inherit" });
	try {
		// Prints nothing, and fails in a clone with no commit: GitHub copies the template after it makes the repository.
		input.exec("git", ["cat-file", "-e", "HEAD"], { cwd: input.repoDir, stdio: "inherit" });
	} catch {
		throw new Error("the clone has no commit, so GitHub had not copied the template into the repository yet");
	}
}
