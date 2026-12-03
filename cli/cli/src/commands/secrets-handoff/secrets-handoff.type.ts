import type { HandOffHeartbeatsInput } from "../heartbeat-handoff/index.js";

/** The seams of the private-file hand-off, shared with the heartbeat and the single-secret ones; every one defaults to the real thing. */
type HandOffSeams = Omit<HandOffHeartbeatsInput, "pings">;

/** One name and value to hand to a person for import. The value is a credential, or empty for a slot a person fills. */
export interface SecretEntry {
	/** The variable's name, as the vault holds it (`CRON_SECRET`). */
	name: string;
	/**
	 * Its value, written only to the private file and never printed, logged or returned. An empty value is a placeholder:
	 * the file gets a blank `NAME=` line, so the import makes the variable and a person fills it in.
	 */
	value: string;
}

export interface HandOffSecretsInput extends HandOffSeams {
	/** What to hand over, in the order it is written. */
	entries: readonly SecretEntry[];
	/** The Environment it is to be imported into, named in the hint. Without one the hint is generic. */
	environment?: string;
}

export interface HandOffSecretsResult {
	/** `ok` when the file was written and dealt with, `fail` otherwise. */
	status: "ok" | "fail";
	/** The names written, in order (never the values). Empty when nothing was written. */
	written: string[];
	/** Why it failed. */
	reason?: string;
}
