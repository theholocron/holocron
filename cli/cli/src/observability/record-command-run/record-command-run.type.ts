import type { Logger } from "@theholocron/observability/core";

import type { CommandLogMode } from "../../config/index.js";
import type { CommandThread } from "../command-thread/index.js";
import type { CommandActor } from "../detect-actor/index.js";

/** What is known about one command run when it ends. Names and numbers only. */
export interface CommandRunInput {
	/** The command path, `sync specs`. */
	command: string;
	/** The names of the flags given, without dashes; never a value. */
	flags: readonly string[];
	/** The process exit code. */
	exitCode: number;
	/** How long the command ran, in milliseconds. */
	durationMs: number;
	/** `owner/repo` of the working directory, when it could be read. */
	repo?: string;
	/** Who ran it. */
	actor: CommandActor;
}

/** The parts of the real world the recorder uses, so a test passes fakes. */
export interface CommandRunDeps {
	/** The CLI's logger: where the `command_run` event goes, and so to Axiom when a dataset and token are set; `flush` waits for it to leave. */
	logger: Pick<Logger, "info" | "flush">;
	/** True in CI and under test: nothing is logged or posted. */
	disabled: boolean;
	/** The `notifications.commandLog` setting, read only once a run is not left out for another reason. */
	mode: () => Promise<CommandLogMode>;
	/** The run's Discord thread, when it has one (step 7); its last post is the run's line. */
	thread?: Pick<CommandThread, "finish">;
	/** Posts one line to the `agent-log` channel. It may throw or hang: the recorder bounds and swallows it. */
	post: (line: string) => Promise<void>;
}
