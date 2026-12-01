import type { PluginToken } from "@theholocron/cli";

import {
	resolveAdminToken,
	resolveDeployToken,
	resolveIssuesToken,
	resolveOrgToken,
	resolvePullsToken,
	resolveReadToken,
	resolveReleaseToken,
	resolveSecretsToken,
	resolveSyncToken,
	resolveUserSyncToken,
} from "./auth.js";
import { EXPECTED } from "./probes/token/expectations.js";

/** The page that makes a fine-grained personal access token, where every token of this plugin is made. */
const TOKEN_PAGE = "https://github.com/settings/personal-access-tokens/new";

/** Adds what a layer's token must and must not be able to do (`EXPECTED`, by `envName`) and where it is made to a token. */
function declared(token: PluginToken): PluginToken {
	return { ...token, page: TOKEN_PAGE, expect: EXPECTED[token.envName] };
}

/**
 * Every token this plugin takes, for `holocron doctor tokens`, with what each layer's token must and must not be able
 * to do. The release token is `optional`: only CI's release workflow reads it (from the org secret), so a development
 * environment has no reason to hold it. So is the pull requests token: only the `agent` layer holds it, because a person
 * has the admin token the `source` capability falls back to.
 */
export const tokens: PluginToken[] = [
	declared(resolveReadToken.token),
	declared(resolveIssuesToken.token),
	declared({ ...resolvePullsToken.token, optional: true }),
	declared(resolveSyncToken.token),
	declared({ ...resolveReleaseToken.token, optional: true }),
	declared(resolveAdminToken.token),
	declared(resolveSecretsToken.token),
	declared(resolveDeployToken.token),
	declared(resolveUserSyncToken.token),
	declared(resolveOrgToken.token),
];
