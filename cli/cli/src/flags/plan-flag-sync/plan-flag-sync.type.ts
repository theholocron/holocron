import type { FlagConfig } from "../../config/index.js";
import type { FlagValue, NewFlag, ProviderFlag } from "../../plugin/capabilities/index.js";

/** A change to a flag's definition: its description and allowed values, never a current value. */
export interface FlagSyncUpdate {
	kind: "update";
	key: string;
	change: { description?: string; values?: FlagValue[] };
	/** One line for a person: what changes. */
	summary: string;
}

/** What `sync flags` decided for one flag. */
export type FlagSyncAction =
	| { kind: "create"; key: string; flag: NewFlag }
	| FlagSyncUpdate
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
