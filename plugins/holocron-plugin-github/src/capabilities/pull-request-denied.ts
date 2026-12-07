import { ProviderApiError } from "@theholocron/cli";

/**
 * Makes GitHub's bare 403 on a pull request write say what refused it. The pull request methods use
 * `HOLOCRON_PULLS_TOKEN` and, with none set, `HOLOCRON_ADMIN_TOKEN`, which is declared for settings and carries no
 * Pull requests permission, so a person's machine (only the `agent` layer holds the pulls token) answers
 * `Resource not accessible by personal access token` and the message alone reads as a broken command. The status and the
 * response body stay on the error; anything that is not a 403 is returned as it was.
 *
 * @param err - what the call threw
 * @param usedPullsToken - whether the call went out with `HOLOCRON_PULLS_TOKEN` (otherwise the admin token's fallback)
 */
export function explainPullRequestDenied(err: unknown, usedPullsToken: boolean): unknown {
	if (!(err instanceof ProviderApiError) || err.status !== 403) return err;
	const which = usedPullsToken
		? "HOLOCRON_PULLS_TOKEN does not carry Pull requests: read and write on this repository"
		: "HOLOCRON_PULLS_TOKEN is not set, so the call used HOLOCRON_ADMIN_TOKEN, which does not carry Pull requests: write";
	return new ProviderApiError(
		`${err.message}. ${which}; make a fine-grained token with Pull requests and Contents read and write on this repository and keep it as HOLOCRON_PULLS_TOKEN (docs: tokens, HOLOCRON_PULLS_TOKEN)`,
		err.status,
		err.details
	);
}
