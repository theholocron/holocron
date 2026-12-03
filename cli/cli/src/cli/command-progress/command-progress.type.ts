/** A command that is not given the start-up spinner, and why. */
export interface ProgressExemption {
	/** The command's words as yargs gives them in `argv._` (`"deploy on-release"`). The commands under it are exempt too unless `exact`. */
	command: string;
	/** Only this command, not the ones under it. */
	exact?: boolean;
	/** Why a spinner would be wrong here: what writes to the terminal other than the CLI itself. */
	reason: string;
}
