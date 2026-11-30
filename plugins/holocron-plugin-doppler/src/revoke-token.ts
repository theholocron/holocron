import { ProviderApiError, type RevokeTokenInput, type RevokeTokenResult } from "@theholocron/cli";

import type { DopplerServiceTokenOptions } from "./mint-token.js";

/**
 * Deletes a Doppler service token through `DELETE /v3/configs/config/tokens/token` by the slug minting returned. A slug
 * lives in one project and config and the command knows only the slug, so it is looked for in each distinct config the
 * plugin's `configs` option names, in order; it refuses, before any call, without a project or a config. The call is
 * made with the personal token, which is never a service token, so the id can never be the token in use and no own-token
 * check is needed. A config that has no such token (404) is skipped, and when none has it the result is
 * `revoked: false`; any other refusal throws. The slug goes in the JSON body, which the client serializes.
 */
export async function revokeDopplerToken(
	input: RevokeTokenInput,
	options: DopplerServiceTokenOptions
): Promise<RevokeTokenResult> {
	const { project } = options;
	if (!project) {
		throw new Error("a Doppler project is required to revoke a service token: set the plugin's project option");
	}
	const configs = [...new Set(Object.values(options.configs ?? {}))];
	if (configs.length === 0) {
		throw new Error("a Doppler config is required to revoke a service token: set the plugin's configs option");
	}
	const client = options.client();
	for (const config of configs) {
		const found = await client.serviceTokens.delete(project, config, input.id).then(
			() => true,
			(err: unknown) => {
				if (err instanceof ProviderApiError && err.status === 404) return false;
				throw err;
			}
		);
		if (found) {
			return {
				revoked: true,
				notes: [
					"anything that still reads with this token stops working: replace it where it is used (`holocron sync secrets`)",
				],
			};
		}
	}
	return {
		revoked: false,
		notes: [
			`Doppler has no service token \`${input.id}\` in ${configs.map((c) => `\`${c}\``).join(", ")} (already deleted or expired)`,
		],
	};
}
