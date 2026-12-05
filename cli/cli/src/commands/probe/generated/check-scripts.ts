import { checkPackageScripts, mergeScripts } from "@theholocron/astromech";

/** One `package.json` of the repo and the scripts it holds. */
export interface ScriptsOfPackage {
	/** Where it sits, relative to the checkout (`.` for the root). */
	location: string;
	scripts: Readonly<Record<string, string>>;
}

export interface CheckScriptsInput {
	/** The root's scripts and every other workspace package's. */
	packages: readonly ScriptsOfPackage[];
	/** What `scriptsFor` and the rest of the root's scripts should be, or `null` when `syncScripts` is `false`. */
	desired: Readonly<Record<string, string>> | null;
	/** The keys the generated `turbo.json` fans out, which guard a real root command (see `mergeScripts`). */
	turboKeys: ReadonlySet<string>;
}

/**
 * The lines that fail the check: a root script that differs from what `scriptsFor` writes (a hand edit is drift, as it
 * is for any generated file), and in every `package.json` a script that breaks a naming or recursion rule
 * (`checkPackageScripts`).
 */
export function checkScripts({ packages, desired, turboKeys }: CheckScriptsInput): string[] {
	const problems: string[] = [];
	for (const { location, scripts } of packages) {
		const file = location === "." ? "package.json" : `${location}/package.json`;
		if (location === "." && desired !== null) {
			for (const name of mergeScripts(scripts, desired, turboKeys).changed) {
				problems.push(
					`${file}: script "${name}" is ${scripts[name] === undefined ? "missing" : JSON.stringify(scripts[name])}, holocron generates ${JSON.stringify(desired[name])}; run \`holocron sync\` and commit the result`
				);
			}
		}
		for (const problem of checkPackageScripts(scripts, location === "." ? "root" : "package")) {
			problems.push(`${file}: ${problem.message}`);
		}
	}
	return problems;
}
