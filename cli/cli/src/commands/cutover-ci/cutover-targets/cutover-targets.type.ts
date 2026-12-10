import type { LoadedConfig } from "../../../config/index.js";
import type { CiStartInput } from "../../../plugin/index.js";

/** A repo that cannot be cut over to a provider. */
export interface CutoverRefusal {
	/** Why this repo cannot be cut over to the provider. */
	problem: string;
}

/** What a repo that can be cut over says about the provider and starts its run with. */
export interface CutoverStart {
	/** What the repo's config says about the provider, for the `config` row. */
	detail: string;
	/** The parameters the run is started with; none when the provider needs none. */
	parameters: NonNullable<CiStartInput["parameters"]>;
}

/** What cutting over to one provider needs: either why the repo cannot, or what to say and what to start with. */
export type CutoverTarget = CutoverRefusal | CutoverStart;

/** One provider's rules: reads the config and says what the cutover needs. */
export type CutoverRule = (loaded: LoadedConfig) => CutoverTarget;
