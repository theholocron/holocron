import type { Probe } from "@theholocron/cli";
import { ProviderApiError, tokenExpectations, tokenRotationRows } from "@theholocron/cli";
import { errorMessage } from "@theholocron/misc-utils";

import { tokens } from "../../auth.js";
import { parseTokenArgs } from "./parse-token-args.js";
import type { TokenProbeContext } from "./token.type.js";

/**
 * The `token` probe for npm. It asks the registry who the token is (`GET /-/whoami`), which proves the token is present
 * and still accepted, and reports what npm cannot tell it:
 *
 * - **token**: a token that cannot be resolved is a `fail` row, and the rows that need no token still follow.
 * - **valid**: `whoami` answered with a user name (a refused token, 401 or 403, is a `fail`, and so is the network).
 * - **rotation**: npm does not expose a token's creation date or expiry to the token (listing tokens needs a logged-in
 *   session), so `tokenRotationRows(undefined, ...)` says so as an `info` row, never a pass. The policy is the
 *   declaration's (30 days, warning 7 days before an expiry).
 * - **permissions**: not readable from npm either, so the probe cannot tell a stage-only token from one that can publish
 *   directly, and says so.
 *
 * With `--layer` (the CLI passes it when `--environment` named a layer) it also says whether that layer is one that
 * should hold the token, against the plugin's `tokens` declaration. It never prints the token.
 */
export function tokenProbe(ctx: TokenProbeContext): Probe {
	return {
		summary:
			"Check the stage-only npm token: that it is set and that the registry accepts it (whoami). npm exposes neither a token's age nor its permissions, so it cannot tell a stage-only token from one that can publish. Read-only.",
		writes: false,
		acceptsToken: true,
		async run(probe) {
			// A token that cannot be resolved is the first finding, not the end of the probe: the rows that need no
			// token (the layer, the rotation policy, the permissions note) still say what they can.
			let resolved = false;
			try {
				probe.secret(ctx.token());
				resolved = true;
				probe.say({ status: "ok", label: "token", detail: "set" });
			} catch (err) {
				probe.say({ status: "fail", label: "token", detail: errorMessage(err) });
			}

			const { layer, tokenName } = parseTokenArgs(probe.args ?? []);
			const filter = { ...(layer ? { layer } : {}), ...(tokenName ? { envName: tokenName } : {}) };
			const declared = tokenExpectations(tokens, filter);
			if (layer) {
				probe.say(
					declared.length > 0
						? { status: "ok", label: layer, detail: "a layer that should hold this token" }
						: {
								status: "info",
								label: layer,
								detail: "not a layer this token is declared for, so it is only described",
							}
				);
			}

			if (!resolved) {
				probe.say({
					status: "info",
					label: "valid",
					detail: "not checked: there is no token to ask the registry about",
				});
			} else {
				try {
					const { username } = await ctx.registry().whoami();
					probe.say({ status: "ok", label: "valid", detail: `the registry accepts it: user ${username}` });
				} catch (err) {
					const status = err instanceof ProviderApiError ? err.status : undefined;
					probe.say({
						status: "fail",
						label: "valid",
						detail:
							status === 401 || status === 403
								? `the registry refused the token (${status}): it is expired, revoked or wrong`
								: errorMessage(err),
					});
				}
			}

			probe.say({ status: "heading", label: "Rotation" });
			// The token is declared for one layer, so a layer it is not declared for is judged by the same policy.
			const { rotation } = declared[0] ?? tokenExpectations(tokens)[0]!;
			for (const row of tokenRotationRows(undefined, rotation, (ctx.now ?? (() => new Date()))())) probe.say(row);

			probe.say({
				status: "info",
				label: "permissions",
				detail: "npm does not report a token's permissions, so they are not checked: this cannot tell a stage-only token from one that can publish directly",
			});
		},
	};
}
