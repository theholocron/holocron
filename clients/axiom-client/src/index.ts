import { datasets } from "./datasets/datasets.js";
import { tokens } from "./tokens/tokens.js";
import { user } from "./user/user.js";
import { type AxiomClientOptions, createAxiomRestClient } from "./utils.js";

export type { AxiomDataset, AxiomQueryInput, CreateAxiomDatasetInput } from "./datasets/datasets.js";
export type { AxiomCapability, AxiomCreatedToken, CreateAxiomTokenInput } from "./tokens/tokens.js";
export type { AxiomUser } from "./user/user.js";
export type { AxiomClientOptions } from "./utils.js";

/** Creates an Axiom API client with `datasets` and `user` groups, both sharing one REST client. */
export function createAxiomClient(opts: AxiomClientOptions) {
	const rest = createAxiomRestClient(opts);
	return {
		datasets: datasets(rest),
		tokens: tokens(rest),
		user: user(rest),
	};
}

/** The client `createAxiomClient` returns. */
export type AxiomClient = ReturnType<typeof createAxiomClient>;
