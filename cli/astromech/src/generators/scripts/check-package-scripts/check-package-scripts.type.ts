/** Where a `package.json` sits in the repo: the root (which holds the suite scripts) or any other package. */
export type PackageRole = "root" | "package";

/** One thing wrong with a script: it breaks a rule. */
export interface PackageScriptProblem {
	/** Every problem fails the build. */
	level: "fail";
	/** The script name the problem is about. */
	script: string;
	/** What is wrong and what to use instead. */
	message: string;
}
