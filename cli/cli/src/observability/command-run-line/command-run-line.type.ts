import type { CommandActor } from "../detect-actor/index.js";

/** What a posted command line says. */
export interface CommandRunLineInput {
	/** The command path, `sync specs`. */
	command: string;
	/** The flag names, without dashes. */
	flags: readonly string[];
	/** The exit code. */
	exitCode: number;
	/** How long it ran, in milliseconds. */
	durationMs: number;
	/** `owner/repo`, when it could be read. */
	repo?: string;
	/** Who ran it. */
	actor: CommandActor;
}
