import type { Probe } from "@theholocron/cli";
import { tokenExpectations } from "@theholocron/cli";

import { tokens } from "../../auth.js";
import { parseTokenArgs } from "./parse-token-args.js";
import type { TokenProbeContext } from "./token.type.js";

/**
 * The `token` probe for Codecov. Codecov has two tokens that do different things, so the probe judges each by what it can
 * do. `--token-name` says which one the CLI is checking; `probe codecov token` with no name is the upload token.
 *
 * - **The upload token** (`HOLOCRON_CODECOV_UPLOAD_TOKEN`, bare `CODECOV_TOKEN`) sends coverage reports and nothing
 *   else. Codecov documents no read that takes it, so the probe asks Codecov nothing: it says the token is set and that
 *   its validity cannot be checked. A 401 from the REST API is never held against it. A revoked upload token shows only
 *   when an upload is refused.
 * - **The API token** (`HOLOCRON_CODECOV_API_TOKEN`, a personal access token) is the value the CLI passes with
 *   `--token`, and is checked against `GET /{service}/{owner}/repos/{repo}/` through `coverage.checkToken()`: `ok`
 *   when Codecov answers, `fail` when it refuses (401 or 403: wrong, revoked or no access), `info` when the repository
 *   is not found (404), `fail` for anything else (the network, a 5xx). For a public repository a 200 proves little,
 *   because the API answers without a token, and the row says so.
 *
 * With `--layer` (the CLI passes it when `--environment` named a layer) it also says whether that layer is one that
 * should hold the token, against the plugin's `tokens` declaration. Codecov reports no permissions for either token. It
 * never prints a token.
 */
export function tokenProbe(ctx: TokenProbeContext): Probe {
	return {
		summary:
			"Check a Codecov token for what it can do: the API token against the REST API, the upload token only that it is set (Codecov has no read for it). Codecov reports no permissions. Read-only.",
		writes: false,
		acceptsToken: true,
		async run(probe) {
			const { layer, tokenName } = parseTokenArgs(probe.args ?? []);
			const isApi = tokenName !== undefined && tokenName === ctx.apiTokenName;
			if (tokenName !== undefined && !isApi && tokenName !== ctx.uploadTokenName) {
				probe.say({
					status: "info",
					label: tokenName,
					detail: `not a token this plugin takes (${ctx.uploadTokenName} or ${ctx.apiTokenName}), so it is not checked`,
				});
				return;
			}

			let apiToken: string | undefined;
			try {
				if (isApi) {
					apiToken = ctx.cliToken;
					if (apiToken === undefined) throw new Error(`no value was given for ${ctx.apiTokenName}`);
					probe.secret(apiToken);
				} else {
					probe.secret(ctx.token());
				}
			} catch (err) {
				probe.say({ status: "fail", label: "token", detail: err instanceof Error ? err.message : String(err) });
				return;
			}
			probe.say({ status: "ok", label: "token", detail: "set" });

			if (layer) {
				const declared =
					tokenExpectations(tokens, { layer, ...(tokenName ? { envName: tokenName } : {}) }).length > 0;
				probe.say(
					declared
						? { status: "ok", label: layer, detail: "a layer that should hold this token" }
						: {
								status: "info",
								label: layer,
								detail: "not a layer this token is declared for, so it is only described",
							}
				);
			}

			if (!isApi) {
				probe.say({
					status: "info",
					label: "Codecov API",
					detail: `${ctx.uploadTokenName} is an upload token: it can send coverage reports and nothing else, and Codecov has no read that accepts it, so whether it is valid cannot be checked (a refused upload is the only sign). It is not asked of the REST API`,
				});
			} else if (!ctx.repo) {
				probe.say({
					status: "info",
					label: "repository",
					detail: "none to ask Codecov about: set the plugin options owner and repo",
				});
			} else {
				try {
					const found = await ctx.coverage(apiToken).checkToken();
					if (found.outcome === "accepted") {
						probe.say({
							status: "ok",
							label: "Codecov API",
							detail: `answered for ${ctx.repo} with this token`,
						});
						if (found.repoPrivate === false) {
							probe.say({
								status: "info",
								label: "public repository",
								detail: "Codecov answers a public repository without a token, so this does not prove the token",
							});
						}
					} else if (found.outcome === "refused") {
						probe.say({
							status: "fail",
							label: "Codecov API",
							detail: `answered ${found.status} for ${ctx.repo}: ${ctx.apiTokenName} must be a personal API token that can see the repository, and this one is wrong, revoked or has no access`,
						});
					} else {
						probe.say({
							status: "info",
							label: "repository",
							detail: `Codecov has no ${ctx.repo}, or the token cannot see it (404)`,
						});
					}
				} catch (err) {
					probe.say({
						status: "fail",
						label: "Codecov API",
						detail: err instanceof Error ? err.message : String(err),
					});
				}
			}

			probe.say({
				status: "info",
				label: "permissions",
				detail: "Codecov has no permission model and reports none, so they are not checked",
			});
		},
	};
}
