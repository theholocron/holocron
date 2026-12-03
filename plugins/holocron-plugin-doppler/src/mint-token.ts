import { type MintTokenInput, type MintTokenResult, tokenExpectations } from "@theholocron/cli";

import { resolveServiceToken, tokens } from "./auth.js";
import type { DopplerClient } from "./rest.js";

/** What minting and revoking read from the plugin's options. */
export interface DopplerServiceTokenOptions {
	/** The Doppler project the service token is scoped to. */
	project?: string;
	/** The config each layer's token is scoped to, by layer (`{ ci: "ci", prod: "prd" }`). */
	configs?: Record<string, string>;
	/** The Doppler client, made on first use so a refusal never needs the caller's token. */
	client: () => DopplerClient;
}

const DAY_MS = 86_400_000;

/**
 * Makes a Doppler **service token** for a layer through `POST /v3/configs/config/tokens`: scoped to the plugin's one
 * project and the config the `configs` option names for that layer, with `read` access (the declaration's `read`
 * permission; its `write` is `absent`) and an expiry from the declared rotation. A personal token cannot make another
 * personal token, which is why the result is a service token. It refuses, before any call, a layer with no declared
 * permissions, no project or no config for the layer. The value is returned once, never printed.
 */
export async function mintDopplerToken(
	input: MintTokenInput,
	options: DopplerServiceTokenOptions
): Promise<MintTokenResult> {
	const envName = resolveServiceToken.token.envName;
	const declared = tokenExpectations(tokens, { layer: input.layer, envName })[0];
	if (!declared || declared.required.length === 0) {
		throw new Error(
			`the Doppler service token declares no permissions for \`${input.layer}\`, so none can be made for it; ` +
				"a token with no declared scope is never made"
		);
	}
	const { project } = options;
	if (!project) {
		throw new Error("a Doppler project is required to make a service token: set the plugin's project option");
	}
	const config = options.configs?.[input.layer];
	if (!config) {
		throw new Error(
			`no Doppler config is named for \`${input.layer}\`: set the plugin's configs option (\`configs: { ${input.layer}: "<config>" }\`)`
		);
	}

	const now = (input.now ?? (() => new Date()))();
	const days = input.expiresInDays ?? declared.rotation.maxAgeDays;
	const expireAt = new Date(now.getTime() + days * DAY_MS).toISOString();
	const created = await options.client().serviceTokens.create({
		project,
		config,
		name: input.name,
		access: "read",
		expireAt,
	});
	if (!created.key) throw new Error("Doppler made the token but returned no value");

	return {
		value: created.key,
		envName,
		id: created.slug,
		expiresAt: expireAt,
		notes: [
			`the token reads the \`${config}\` config of \`${project}\` only and cannot write`,
			"Doppler shows the value once; it is not stored anywhere else",
			"the id is the token's slug, what `holocron provider doppler revoke` takes",
		],
	};
}
