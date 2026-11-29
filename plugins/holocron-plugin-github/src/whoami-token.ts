import type { PluginToken, ProviderAction, WhoamiInput } from "@theholocron/cli";

import type { ResolveTokenInput } from "./auth.js";

/** The token `whoami` describes when none is named. */
export const DEFAULT_WHOAMI_TOKEN = "HOLOCRON_READ_TOKEN";

/** What `whoamiToken()` needs besides the plugin options. */
export interface WhoamiTokenDeps {
	/** Each token's resolver, by environment variable. */
	resolvers: Readonly<Record<string, (input: ResolveTokenInput) => string>>;
	/** The plugin's declared tokens. */
	tokens: readonly PluginToken[];
	/** Builds the action from the chosen token's description (`whoamiAction`, with the plugin's `verifyToken`). */
	build: (input: Omit<WhoamiInput, "verify">) => ProviderAction;
}

/**
 * GitHub's `whoami`. The plugin holds nine tokens, so the one described is the option `whoamiToken` (an environment
 * variable name such as `HOLOCRON_ADMIN_TOKEN`, set through `--with whoamiToken=...`), default `HOLOCRON_READ_TOKEN`.
 * The first row says which token that is and why; the rest are `whoamiAction()`'s, over that token's declaration only.
 * An unknown name is a failing row listing the known ones. GitHub sends a token's expiry on the `GET /user` response,
 * which `verifyToken` already reads, so no separate lifetime call is made.
 */
export function whoamiToken(
	options: ResolveTokenInput & { whoamiToken?: string },
	deps: WhoamiTokenDeps
): ProviderAction {
	const name = options.whoamiToken ?? DEFAULT_WHOAMI_TOKEN;
	const how = options.whoamiToken === undefined ? "the default" : "chosen by the whoamiToken option";
	const resolver = deps.resolvers[name];
	return async (ctx) => {
		if (!resolver) {
			return [
				{
					id: "github:whoami:token",
					title: "github token",
					status: "fail",
					detail: `${name} is not a GitHub token of this plugin`,
					problems: [`known: ${Object.keys(deps.resolvers).join(", ")}`],
				},
			];
		}
		const action = deps.build({
			provider: "github",
			token: () => resolver(options),
			tokens: deps.tokens.filter((t) => t.envName === name),
			proveWith: `holocron probe github token --environment <layer> (or --token-name ${name})`,
		});
		return [
			{
				id: "github:whoami:token",
				title: "token",
				status: "ok",
				detail: `${name} (${how}; the plugin holds ${Object.keys(deps.resolvers).length} tokens)`,
				problems: [],
			},
			...(await action(ctx)),
		];
	};
}
