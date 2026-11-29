import { type MintTokenInput, type MintTokenResult, resolveValue, tokenExpectations } from "@theholocron/cli";
import { PREFIX } from "@theholocron/env-utils/lookup";

import { resolvePersonalToken, resolveToken, tokens } from "./auth.js";
import { type AxiomCapability, createAxiomClient } from "./rest.js";

/** What `mintAxiomToken()` reads from the plugin's options. */
export interface MintAxiomTokenOptions {
	/** The dataset the new token is scoped to. */
	dataset?: string;
	/** Environment for resolving the org id and the personal token, and for tests. */
	env?: Record<string, string | undefined>;
	baseUrl?: string;
	fetch?: typeof fetch;
}

const DAY_MS = 86_400_000;

/**
 * The dataset capability each declared permission grants. `read` (the dataset's own metadata, for `doctor logs`) has no
 * capability Axiom documents, so it is not requested and a note says so rather than guessing a name.
 */
const CAPABILITIES: Partial<Record<string, { name: string; capability: AxiomCapability }>> = {
	ingest: { name: "ingest", capability: { Access: "allow", Actions: ["create"] } },
	query: { name: "query", capability: { Access: "allow", Actions: ["read"] } },
};

/**
 * Makes an Axiom API token for a layer through `POST /v2/tokens`, scoped to the one dataset and to the permissions the
 * plugin declares `required` for that layer (`PluginToken.expect`), with an expiry from the declared rotation. It needs
 * a personal access token (`HOLOCRON_AXIOM_PERSONAL_TOKEN`) and the organization id (`HOLOCRON_AXIOM_ORG`) and refuses,
 * before any call, a layer with no declared permissions, no dataset, no org id or no personal token. It never grants an
 * organization capability. The value is returned, never printed.
 */
export async function mintAxiomToken(input: MintTokenInput, options: MintAxiomTokenOptions): Promise<MintTokenResult> {
	const envName = resolveToken.token.envName;
	const declared = tokenExpectations(tokens, { layer: input.layer, envName })[0];
	if (!declared || declared.required.length === 0) {
		throw new Error(
			`the Axiom token declares no permissions for \`${input.layer}\`, so none can be made for it; ` +
				"a token with no declared scope is never made"
		);
	}
	const { dataset } = options;
	if (!dataset) {
		throw new Error(
			"an Axiom dataset is required to make a token: set the plugin's dataset option or HOLOCRON_AXIOM_DATASET"
		);
	}
	const orgId = resolveValue(["AXIOM_ORG"], options.env, { prefix: PREFIX });
	if (!orgId) {
		throw new Error(
			"an Axiom organization id is required to make a token: set HOLOCRON_AXIOM_ORG (the `axiom-abcd` of your console URL)"
		);
	}
	const personal = resolvePersonalToken({ env: options.env });

	const granted = declared.required.flatMap((permission) => {
		const entry = CAPABILITIES[permission];
		return entry ? [entry] : [];
	});
	const unscoped = declared.required.filter((permission) => !CAPABILITIES[permission]);
	// A declaration that maps to nothing sends no capability, which Axiom refuses with a 400 ("No capability set").

	const now = (input.now ?? (() => new Date()))();
	const days = input.expiresInDays ?? declared.rotation.maxAgeDays;
	const created = await createAxiomClient({
		token: personal,
		orgId,
		baseUrl: options.baseUrl,
		fetch: options.fetch,
	}).tokens.create({
		name: input.name,
		description: `Made by holocron for the ${input.layer} layer`,
		expiresAt: new Date(now.getTime() + days * DAY_MS).toISOString(),
		datasetCapabilities: {
			[dataset]: Object.fromEntries(granted.map((g) => [g.name, g.capability])),
		},
	});
	if (!created.token) throw new Error("Axiom made the token but returned no value");

	return {
		value: created.token,
		envName,
		id: created.id,
		...(created.expiresAt ? { expiresAt: created.expiresAt } : {}),
		notes: [
			`the token reaches the \`${dataset}\` dataset only, with no organization capability`,
			...(unscoped.length > 0
				? [
						`not requested, because Axiom documents no capability for it: ${unscoped.join(", ")}; run \`holocron probe axiom token --environment ${input.layer}\` to see what the token reaches`,
					]
				: []),
		],
	};
}
