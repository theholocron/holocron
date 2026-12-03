import type { handOffSecrets } from "../../secrets-handoff/secrets-handoff.js";

/** The collaborators of {@link handOffSeam}; each defaults to the real one. */
export interface HandOffSeamDeps {
	handOffSecrets: typeof handOffSecrets;
	/** The repository root the private directory sits under, found from the working directory. */
	findRoot: (cwd: string) => string;
	/** Whether there is a terminal to ask on. Defaults to `process.stdin.isTTY`. */
	interactive: () => boolean;
}
