export interface ScopeVariantsInput {
	/** The names of the template's own packages, as the `package.json` files carry them (`@theholocron/package-a`). */
	packageNames: readonly string[];
	/** The template's slug, taken from its root `package.json` (`monorepo-template`). */
	templateSlug: string;
	/** The new repo's name. */
	name: string;
	/** The npm scope of the new repo's packages, without the `@`. */
	scope: string;
	/** The org that owns the templates, whose scope the template's packages carry. */
	templateScope: string;
}

export interface CollectPackageNamesInput {
	dir: string;
	walkFiles: (dir: string) => string[];
	readFile: (filepath: string) => string;
	/** Only a name in this scope (without the `@`) is a package of the template. */
	templateScope: string;
}
