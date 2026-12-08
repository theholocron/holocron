import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** Every file path a `package.json` field names: a string, or the strings nested in a conditions object. */
function targets(value: unknown): string[] {
	if (typeof value === "string") return [value];
	if (Array.isArray(value)) return value.flatMap(targets);
	if (value && typeof value === "object") return Object.values(value).flatMap(targets);
	return [];
}

/**
 * A published package whose `exports` name a file the build does not write installs fine and then fails at the first
 * `import` (holocron#3136: six utils named `dist/index.js` while the build wrote `dist/index.mjs`). After a build,
 * every relative path in `exports`, `main`, `module` and `types` must exist in the package.
 *
 * A pattern (`./features/*`) and `./package.json` are skipped: the first is not a file and the second is always
 * served. A package with no `package.json` in `packageDir` is not this check's business.
 */
export function checkPackageExports(packageDir: string): void {
	let manifest: Record<string, unknown>;
	try {
		manifest = JSON.parse(readFileSync(join(packageDir, "package.json"), "utf8")) as Record<string, unknown>;
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
		throw error;
	}

	const named = [
		...targets(manifest.exports),
		...targets(manifest.main),
		...targets(manifest.module),
		...targets(manifest.types),
	]
		.filter((path) => path.startsWith("./") && !path.includes("*") && path !== "./package.json")
		.filter((path, index, all) => all.indexOf(path) === index);

	const missing = named.filter((path) => !existsSync(join(packageDir, path)));
	if (missing.length === 0) return;

	throw new Error(
		`check-package-exports: package.json names ${missing.join(", ")}, which the build did not write -- ` +
			`an install would work and the first import would fail. Make \`exports\` match the files in dist. Refs: holocron#3136`
	);
}
