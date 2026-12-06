import type { NewExecOptions } from "../new.type.js";

/** What {@link cloneRepo} needs. */
export interface CloneRepoInput {
	/** The HTTPS URL the provider gave for the new repository. */
	cloneUrl: string;
	/** The folder to clone into. */
	repoDir: string;
	/** The directory to run `git` in. */
	cwd: string;
	/** The admin token; it reaches `git` only through the child's environment. */
	token: string;
	/** Runs a subprocess. */
	exec: (cmd: string, args: string[], opts: NewExecOptions) => void;
}
