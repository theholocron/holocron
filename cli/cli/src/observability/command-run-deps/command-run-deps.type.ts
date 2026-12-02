import type { Logger } from "@theholocron/observability/core";

/** What the real recorder dependencies are built from. */
export interface CommandRunDepsInput {
	/** The directory the command ran in: where `holocron.config` is read from. */
	cwd: string;
	/** `--org`, when given. */
	org?: string;
	/** The CLI's logger. */
	logger: Pick<Logger, "info" | "flush">;
}
