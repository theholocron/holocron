import type { NewInstanceDeps } from "../run-new-instance/run-new-instance.type.js";

/** What every write seam of `holocron new instance` is given: where it runs, and how it was asked to. Never a value. */
export type { InstanceSeamContext } from "../new-instance.type.js";

/** The seams of {@link NewInstanceDeps} that write something, or ask. */
export type WriteSeams = Pick<
	NewInstanceDeps,
	"ensureProject" | "generate" | "createApp" | "handOff" | "sync" | "deploy" | "confirm"
>;
