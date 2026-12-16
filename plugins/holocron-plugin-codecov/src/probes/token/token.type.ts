import type { Coverage } from "@theholocron/cli";

/** What the `token` probe reads from the plugin: the resolved token and the capability it checks it through. */
export interface TokenProbeContext {
	/** The resolved Codecov upload token, marked secret so it is never printed. Throws an `AuthError` when none is set. */
	token: () => string;
	/** The `coverage` capability; given the API token it asks Codecov with that token, else with the plugin's own. */
	coverage: (apiToken?: string) => Coverage;
	/** The variable the upload token is held in (`HOLOCRON_CODECOV_UPLOAD_TOKEN`). */
	uploadTokenName: string;
	/** The variable the API token is held in (`HOLOCRON_CODECOV_API_TOKEN`), the only one asked of the REST API. */
	apiTokenName: string;
	/** The value of `--token`, which with `--token-name <the API token>` is that token. */
	cliToken?: string | undefined;
	/** `owner/repo` the probe asks about, or `undefined` when the plugin options name no repository. */
	repo: string | undefined;
}

/** What follows `probe codecov token`: the layer the token is held in and which declared token it is. */
export interface TokenProbeArgs {
	/** `--layer <word>`, passed by the CLI when `--environment` named a layer. */
	layer?: string;
	/** `--token-name <VAR>`, passed by the CLI with `--environment`: the declared token being checked. */
	tokenName?: string;
}
