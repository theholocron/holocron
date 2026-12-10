import type { LoadedConfig } from "../../../config/index.js";
import type { CiStartInput } from "../../../plugin/index.js";

/** What cutting over to one provider needs: either why the repo cannot, or what to say and what to start with. */
export type CutoverTarget =
	| {
			/** Why this repo cannot be cut over to the provider. */
			problem: string;
	  }
	| {
			/** What the repo's config says about the provider, for the `config` row. */
			detail: string;
			/** The parameters the run is started with; none when the provider needs none. */
			parameters: NonNullable<CiStartInput["parameters"]>;
	  };

/** One provider's rules: reads the config and says what the cutover needs. */
export type CutoverRule = (loaded: LoadedConfig) => CutoverTarget;
