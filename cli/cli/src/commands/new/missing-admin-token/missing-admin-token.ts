/**
 * What `new repo` says when it finds no GitHub admin token, before it creates anything: the variable, the 1Password
 * Environments of the repository it is run from (`dev` holds it, `local` overrides it on one machine), and the two
 * other ways to give it.
 *
 * @param slug - The `<org>/<repo>` the Environments are named after, when it can be told.
 */
export function missingAdminToken(slug?: string): string {
	const home = slug ?? "<org/repo>";
	return [
		"no GitHub admin token found, so nothing was created. `new repo` needs HOLOCRON_ADMIN_TOKEN before it creates anything.",
		`  - Put HOLOCRON_ADMIN_TOKEN in the 1Password Environment "${home} - dev" of the repository you run this from ("${home} - local" overrides it on this machine), or in the environment or a .env file.`,
		"  - Or store it in the keyring: holocron new token github.admin <token>",
		"  - Or pass it for this run: --token <token>",
	].join("\n");
}
