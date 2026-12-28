import type { FlagConfig } from "../../config/index.js";
import type { FlagValue, NewFlag, ProviderFlag } from "../../plugin/capabilities/index.js";

/** What `sync flags` decided for one flag. */
export type FlagSyncAction =
	| { kind: "create"; key: string; flag: NewFlag }
	| {
			kind: "update";
			key: string;
			change: { description?: string; values?: FlagValue[] };
			/** One line for a person: what changes. */
			summary: string;
	  }
	| { kind: "ok"; key: string }
	| { kind: "fail"; key: string; message: string }
	| { kind: "info"; key: string; message: string };

/** Input for {@link planFlagSync}. */
export interface PlanFlagSyncInput {
	/** The flags the app declares. */
	declared: readonly FlagConfig[];
	/** The flags the provider holds for the app. */
	held: readonly ProviderFlag[];
	/** The environments the provider has. */
	environments: readonly string[];
}
