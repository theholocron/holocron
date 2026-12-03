import type { TokenExpectation } from "@theholocron/cli";

/**
 * What each layer's Doppler **service token** (`HOLOCRON_DOPPLER_SERVICE_TOKEN`) is meant to carry, the same as "What each
 * Doppler service token needs" in `docs/src/content/docs/tokens.mdx`. A service token is scoped to one project and one
 * config and is what CI (`ci`) and a deployment (`prod`) read their secrets with: it reads, and never writes.
 * `holocron provider doppler token` makes it from this declaration. The layers a person works in (`local`, `dev`) use the
 * personal token. Change it and that table together.
 */
export const SERVICE_EXPECTED: TokenExpectation = {
	permissions: {
		ci: { read: "required", write: "absent" },
		prod: { read: "required", write: "absent" },
	},
};
