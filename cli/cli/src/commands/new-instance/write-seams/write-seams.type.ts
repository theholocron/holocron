import type { ParsedTokenArgs } from "@theholocron/kyber/secrets";

import type { NewInstanceDeps } from "../run-new-instance/run-new-instance.type.js";

/** What every write seam of `holocron new instance` is given: where it runs, and how it was asked to. Never a value. */
export interface InstanceSeamContext {
	/** The directory the command ran in (the repository root or an app's folder); apps are found from it. */
	cwd: string;
	/** `--dry-run`: the seams read and write nothing. */
	dryRun: boolean;
	/** What `--token` parsed to (`tokenContext()`), handed on to every plugin the seams load. */
	tokens: ParsedTokenArgs;
	/** The organization, from `--org` or the config; resolved again from the app's own config when absent. */
	org?: string | undefined;
	/** Where names and paths go (never a value). */
	print: (line: string) => void;
}

/** The seams of {@link NewInstanceDeps} that write something, or ask. */
export type WriteSeams = Pick<
	NewInstanceDeps,
	"ensureProject" | "generate" | "createApp" | "handOff" | "sync" | "deploy" | "confirm"
>;
