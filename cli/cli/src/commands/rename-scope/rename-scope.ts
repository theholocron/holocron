import path from "node:path";

import type { CollectPackageNamesInput, ScopeVariantsInput } from "./rename-scope.type.js";

/** An npm scope, without the `@`: lowercase letters, digits and `-`, `.`, `_`, `~`, starting with a letter or digit. */
const SCOPE = /^[a-z0-9][a-z0-9._~-]*$/;

export class ScopeError extends Error {
	override name = "ScopeError";
}

/**
 * The npm scope of the new repo's packages: `--scope` (with or without the `@`), else the org that owns the new repo.
 * A scope npm would refuse is an error, found before anything is created.
 */
export function resolveScope(scope: string | undefined, org: string): string {
	const chosen = (scope ?? org).trim().replace(/^@/, "");
	if (!SCOPE.test(chosen)) {
		throw new ScopeError(
			`"${scope ?? org}" is not an npm scope: use lowercase letters, digits and - . _ ~ (e.g. acme).`
		);
	}
	return chosen;
}

/**
 * The names of the packages the template ships: the `name` of every `package.json` in the clone that is in the
 * templates' scope. A file that cannot be read or parsed, or has no such name, adds none.
 */
export function collectPackageNames(input: CollectPackageNamesInput): string[] {
	const names: string[] = [];
	for (const file of input.walkFiles(input.dir)) {
		if (path.basename(file) !== "package.json") continue;
		try {
			const pkg = JSON.parse(input.readFile(file)) as { name?: unknown };
			if (typeof pkg.name === "string" && pkg.name.startsWith(`@${input.templateScope}/`)) names.push(pkg.name);
		} catch {
			// a manifest that cannot be read has no name to rename
		}
	}
	return names;
}

/**
 * Search and replacement pairs that move each of the template's packages to the new scope. A name that starts with the
 * template's slug (`@theholocron/monorepo-template-site`) also takes the new repo's name (`@acme/my-repo-site`); any
 * other (`@theholocron/package-a`) keeps its own and takes only the scope. Longest first, so a name that starts
 * another is not cut short. A dependency on a package outside the template (`@theholocron/eslint-config`) is not listed,
 * so it stays.
 */
export function scopeVariants(input: ScopeVariantsInput): Array<[string, string]> {
	const prefix = `@${input.templateScope}/`;
	return [...new Set(input.packageNames)]
		.map((full): [string, string] => {
			const rest = full.slice(prefix.length);
			const renamed = rest.startsWith(input.templateSlug)
				? input.name + rest.slice(input.templateSlug.length)
				: rest;
			return [full, `@${input.scope}/${renamed}`];
		})
		.sort((a, b) => b[0].length - a[0].length);
}
