/** One change of a release: a commit subject and the tickets it names. */
export interface ReleaseChange {
	/** The conventional commit subject, less a trailing `(#123)` (that number is in `issues`). */
	subject: string;
	/** The ticket numbers the subject and the commit's `Closes`/`Fixes`/`Resolves`/`Refs` lines name, once each. */
	issues: number[];
}

/** Runs `git` with these arguments in the repository and returns its output; throws when git fails. */
export type ReleaseGit = (cwd: string, args: string[]) => string;
