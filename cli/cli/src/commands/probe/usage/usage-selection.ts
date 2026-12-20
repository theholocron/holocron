import { USAGE_FLAGS, USAGE_PROVIDER } from "./usage-probes.js";

/** The `probe` options `usage` reads. */
export interface UsageSelectionInput {
	provider?: string;
	probe?: string;
	since?: string;
	json?: boolean;
	[flag: string]: unknown;
}

/**
 * What `holocron probe usage --vercel [--since] [--json]` means: the probes to run (one per provider flag given) and
 * the words they get. Outside `probe usage` with no probe named, or with no flag, there is nothing to select and the
 * command runs as it always did (`probe usage` lists, `probe usage vercel` runs that probe).
 */
export function usageSelection(input: UsageSelectionInput): { probes: string[]; args: string[] } {
	if (input.provider !== USAGE_PROVIDER || input.probe) return { probes: [], args: [] };
	return {
		probes: USAGE_FLAGS.filter((flag) => input[flag] === true),
		args: [...(input.since ? ["--since", input.since] : []), ...(input.json ? ["--json"] : [])],
	};
}
