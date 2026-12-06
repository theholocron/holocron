/**
 * What `new repo` says when it finds no GitHub admin token, before it creates anything: the variable, the 1Password
 * Environment of the new repository it belongs in, and the two other ways to give it.
 */
export function missingAdminToken(repo: string): string {
	return [
		"no GitHub admin token found, so nothing was created. `new repo` needs HOLOCRON_ADMIN_TOKEN before it creates anything.",
		`  - Put HOLOCRON_ADMIN_TOKEN in the 1Password Environment "${repo} - local", or in the environment or a .env file.`,
		"  - Or store it in the keyring: holocron new token github.admin <token>",
		"  - Or pass it for this run: --token <token>",
	].join("\n");
}
