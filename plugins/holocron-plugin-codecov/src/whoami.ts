import type { ProviderAction, VerifyTokenResult } from "@theholocron/cli";
import { whoamiAction } from "@theholocron/cli";

import { AuthError, resolveApiToken, resolveToken, type ResolveTokenInput, tokens } from "./auth.js";
import { createCodecovClient } from "./rest.js";
import { type CodecovTargetOptions, describeTarget, resolveTarget } from "./target.js";

/** What `codecovWhoami()` reads: the plugin's token and repository options and the test overrides. */
export interface CodecovWhoamiOptions extends ResolveTokenInput, CodecovTargetOptions {
	/** Override base URL for tests. */
	baseUrl?: string;
	/** Override `fetch` for tests. */
	fetch?: typeof fetch;
}

/** The command that proves what the tokens reach. */
const PROVE = "holocron probe codecov token --environment ci";

/**
 * Codecov's `whoami` (`holocron provider codecov whoami`). Codecov has two tokens and only one can be asked anything:
 * the personal API token (`HOLOCRON_CODECOV_API_TOKEN`), which the REST API takes as a bearer token, so it is the one
 * described, through the repository read the plugin already uses. The repository upload token is not documented as
 * accepted by the REST API, so when it is the only one held the action says what it is and that Codecov cannot say who
 * it belongs to or when it expires (a skipped row, never a failure) and points at the `token` probe. With neither
 * held it is a failing `codecov:whoami:token` row saying how to set one. Codecov's API has no endpoint that describes
 * the current token or its expiry, so there is no lifetime reader and no token value is ever printed.
 */
export function codecovWhoami(options: CodecovWhoamiOptions): ProviderAction {
	const target = resolveTarget(options);
	const apiInput: ResolveTokenInput = { env: options.env, keyring: options.keyring };
	const verify = async (token: string): Promise<VerifyTokenResult> => {
		if (!target) {
			return { ok: false, message: "no repository to ask about: set the plugin options owner and repo" };
		}
		const where = describeTarget(target);
		try {
			const found = await createCodecovClient({
				token,
				baseUrl: options.baseUrl,
				fetch: options.fetch,
			}).repos.get(target.service, target.owner, target.repo);
			return {
				ok: true,
				subject: found.private
					? `Codecov API token: can read the private repository ${where}`
					: `Codecov API token: can read ${where}, which is public and answers without a token, so this does not prove the token`,
			};
		} catch (err) {
			return { ok: false, message: `Codecov did not accept the API token for ${where}: ${String(err)}` };
		}
	};
	const api = whoamiAction({
		provider: "codecov",
		token: () => resolveApiToken(apiInput),
		verify,
		tokens: tokens.filter((t) => t.envName === resolveApiToken.token.envName),
		proveWith: PROVE,
	});
	return async (ctx) => {
		try {
			resolveApiToken(apiInput);
		} catch (err) {
			if (!(err instanceof AuthError)) throw err;
			return uploadOnly(options);
		}
		return api(ctx);
	};
}

/** The rows when no API token is held: what the upload token is, or how to set a token at all. */
function uploadOnly(options: CodecovWhoamiOptions): ReturnType<ProviderAction> {
	try {
		resolveToken(options);
	} catch (err) {
		return Promise.resolve([
			{
				id: "codecov:whoami:token",
				title: "codecov token",
				status: "fail",
				detail: `no Codecov token is set. Set HOLOCRON_CODECOV_API_TOKEN (a personal API token) to see who it is, or the upload token: ${(err as Error).message}`,
				problems: [],
			},
		]);
	}
	return Promise.resolve([
		{
			id: "codecov:whoami:token",
			title: "codecov token",
			status: "skip",
			detail: `only the repository upload token (${resolveToken.token.envName}) is held. Codecov cannot say who an upload token belongs to or when it expires, and its REST API is not documented to accept it. Set HOLOCRON_CODECOV_API_TOKEN to describe an API token, or run \`${PROVE}\``,
			problems: [],
		},
	]);
}
