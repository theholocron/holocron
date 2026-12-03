import { AuthError, createResolveToken, type PluginToken, type ResolveTokenInput } from "@theholocron/cli";

import { EXPECTED } from "./probes/token/expectations.js";
import { verifyBotToken } from "./verify-bot-token.js";

export { AuthError };
export type { ResolveTokenInput };

// For Discord, the "token" stored in the keyring is the full webhook URL.
/** Resolves the Discord webhook URL from `--token`, `HOLOCRON_DISCORD_WEBHOOK`, `DISCORD_WEBHOOK_URL` or the keyring, and throws an `AuthError` when none is set. */
export const resolveToken = createResolveToken({
	envName: "HOLOCRON_DISCORD_WEBHOOK",
	vendorEnvName: "DISCORD_WEBHOOK_URL",
	keyringService: "discord",
	errorMessage:
		"no Discord webhook URL found. Pass --token <WEBHOOK_URL>, set HOLOCRON_DISCORD_WEBHOOK / DISCORD_WEBHOOK_URL, " +
		"or run: holocron new token discord <https://discord.com/api/webhooks/...>",
});

// Provisioning (channels, roles, webhooks) needs a bot token, not a webhook URL.
/** Resolves the Discord bot token used to provision channels, roles and webhooks, from `HOLOCRON_DISCORD_BOT_TOKEN`, `DISCORD_BOT_TOKEN` or the keyring. */
export const resolveBotToken = createResolveToken({
	envName: "HOLOCRON_DISCORD_BOT_TOKEN",
	vendorEnvName: "DISCORD_BOT_TOKEN",
	// Dotted like `github.admin`: `holocron new token discord.holonet <token>` stores it directly (no plugin lookup).
	keyringService: "discord.holonet",
	errorMessage:
		"no Discord bot token found. Set HOLOCRON_DISCORD_BOT_TOKEN (or DISCORD_BOT_TOKEN), or run: " +
		"holocron new token discord.holonet <token> — it is the bot token from the Discord developer portal " +
		"(Bot → Reset Token), not a webhook URL.",
});

// Signing members in (`link account`) needs the application's OAuth client secret, a third credential.
/** Resolves the Discord application's OAuth client secret used to sign members in, from `HOLOCRON_DISCORD_CLIENT_SECRET`, `DISCORD_CLIENT_SECRET` or the keyring. */
export const resolveClientSecret = createResolveToken({
	envName: "HOLOCRON_DISCORD_CLIENT_SECRET",
	vendorEnvName: "DISCORD_CLIENT_SECRET",
	keyringService: "discord.holonet.oauth",
	errorMessage:
		"no Discord client secret found. Set HOLOCRON_DISCORD_CLIENT_SECRET (or DISCORD_CLIENT_SECRET), or run: " +
		"holocron new token discord.holonet.oauth <secret> — it is the client secret from the developer portal " +
		"(OAuth2 → Reset Secret), which the API cannot create or read.",
});

/**
 * Every token this plugin takes, for `holocron doctor secrets --verify`. `verifyToken` checks a webhook URL, so the bot token has
 * its own `verify` (it asks for the bot's application) and the OAuth client secret, which cannot be checked without a
 * sign-in, is listed but not handed to it. The bot's `expect` is what each
 * layer's token must carry (membership of the server and the permissions `setup` needs). The webhook is the last resort for a post that names no
 * channel, alias or `defaultChannel`, so nothing needs it by default (`optional`).
 */
export const tokens: PluginToken[] = [
	{ ...resolveToken.token, optional: true },
	{
		...resolveBotToken.token,
		verify: (token) => verifyBotToken(token),
		page: "https://discord.com/developers/applications",
		expect: EXPECTED,
	},
	{ ...resolveClientSecret.token, verifiable: false },
];
