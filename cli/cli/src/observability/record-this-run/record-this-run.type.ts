import type { CliRunInput } from "../record-cli-run/index.js";

/** A finished command plus the one global option the post needs. */
export interface ThisRunInput extends CliRunInput {
	/** `--org`, when given. */
	org?: string;
}
