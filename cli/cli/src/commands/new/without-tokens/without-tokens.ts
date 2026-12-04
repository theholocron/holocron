/** The names of variables that hold a credential for GitHub, this CLI or 1Password. */
const CREDENTIAL_NAME = /^(HOLOCRON|GITHUB|GH|OP)_.*(TOKEN|SECRET|KEY)$/;

/**
 * A copy of `env` without the variables that hold a credential for GitHub (`GITHUB_TOKEN`, `GH_TOKEN`), this CLI
 * (`HOLOCRON_*_TOKEN`) or 1Password (`OP_SERVICE_ACCOUNT_TOKEN`): names that start with one of those prefixes and end in
 * `TOKEN`, `SECRET` or `KEY`. Everything else (`PATH`, `HOME`, proxy and registry settings) stays, so a program started
 * with it still finds its tools.
 */
export function withoutTokens(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
	return Object.fromEntries(Object.entries(env).filter(([name]) => !CREDENTIAL_NAME.test(name)));
}
