import { describeError } from "@theholocron/kyber/ui";

import { PluginLoader } from "../../plugin/index.js";
import { memoVault } from "../doctor-secrets/index.js";
import { ownerEnvironments } from "../owner-environments/index.js";
import { defaultProviderTokens, environmentTokens, withEnvironmentValues } from "../probe/probe-token/index.js";
import { TOKEN_ID } from "../provider/provider-revoke/index.js";
import type { ReadLayerTokenIdInput, TokenIdResult } from "./token-id.type.js";

/**
 * Asks a provider's plugin for the vendor's id of the token one layer holds, the way `holocron doctor tokens` hands a
 * plugin that token: the layer's Environment is read in memory (`environmentTokens()`, the vault wrapped by
 * `memoVault()`), the loader is built again with the held token as the provider's `cliToken`, the Environment's plain
 * values are in `process.env` for the call only (`withEnvironmentValues()`), and the plugin's `readTokenId` answers.
 *
 * It fails closed and never guesses: an Environment that cannot be read, a layer that does not hold the token, a
 * provider with no `readTokenId`, an answer that is not a plain id (what `provider <name> revoke` accepts) or a
 * throw all come back as a `reason`. The token's value is never returned, and a reason is scrubbed of it.
 *
 * @param input - The token to look for and the seams that replace the vault and the plugins in tests.
 * @returns The id, or the reason it could not be read.
 */
export async function readLayerTokenId(input: ReadLayerTokenIdInput): Promise<TokenIdResult> {
	const { provider, layer, envName } = input;
	let token: string | undefined;
	let plain: Readonly<Record<string, string>>;
	try {
		/* v8 ignore next -- the real importer reads installed plugin packages, which tests replace with `providerTokens` */
		const tokens = await (input.providerTokens ?? defaultProviderTokens(input.loaded))(provider);
		const found = await environmentTokens({
			provider,
			environment: layer,
			repoRoot: input.context.repoRoot,
			gitExec: input.gitExec,
			configured: ownerEnvironments(input.loaded.resolved).names,
			vault: input.loader.has("vault") ? memoVault(input.loader.get("vault")) : undefined,
			tokens,
		});
		token = found.held.find((h) => h.envName === envName)?.token;
		plain = found.plain;
	} catch (err) {
		return { reason: `the ${layer} Environment could not be read: ${describeError(err)}` };
	}
	if (token === undefined) return { reason: `the ${layer} Environment does not hold ${envName}` };

	const context = { ...input.context, cliTokens: { ...input.context.cliTokens, [provider]: token } };
	/* v8 ignore start -- the real loader imports plugin packages, which tests replace with `makeLoader` */
	const makeLoader =
		input.makeLoader ??
		((c) => new PluginLoader(input.loaded.resolved, c, undefined, { extraProviders: input.extraProviders ?? [] }));
	/* v8 ignore stop */
	try {
		const answer = await withEnvironmentValues(plain, async () => {
			const reloaded = makeLoader(context);
			await reloaded.load();
			const read = reloaded.tokenIdReaders().get(provider);
			return read ? { id: await read() } : undefined;
		});
		if (answer === undefined) return { reason: `${provider} cannot say the id of its token` };
		if (answer.id === undefined) return { reason: `${provider} did not report an id for this token` };
		if (!TOKEN_ID.test(answer.id)) return { reason: `${provider} reported something that is not a plain token id` };
		return { id: answer.id };
	} catch (err) {
		return { reason: `${provider} could not read the id: ${describeError(err).split(token).join("[redacted]")}` };
	}
}
