/** The collaborators of {@link confirmSeam}; each defaults to the real one. */
export interface ConfirmSeamDeps {
	/** Whether there is a terminal to ask on. Defaults to `process.stdin.isTTY`. */
	isTTY: () => boolean;
	/** Asks a yes/no question, defaulting to no. Defaults to `@inquirer/prompts`, loaded only when it is asked. */
	ask: (message: string) => Promise<boolean>;
}
