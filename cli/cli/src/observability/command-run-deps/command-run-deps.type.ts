import type { Logger } from "@theholocron/observability/core";

import type { CommandActor } from "../detect-actor/index.js";

/** What the real recorder dependencies are built from. */
export interface CommandRunDepsInput {
	/** The directory the command ran in: where `holocron.config` is read from. */
	cwd: string;
	/** `--org`, when given. */
	org?: string;
	/** The command path, `sync specs`: it names the thread. */
	command: string;
	/** Who is running. */
	actor: CommandActor;
	/** Overrides the CI and test check (`commandLogDisabled()`); for tests. */
	disabled?: boolean;
	/** The CLI's logger. */
	logger: Pick<Logger, "info" | "flush">;
}
