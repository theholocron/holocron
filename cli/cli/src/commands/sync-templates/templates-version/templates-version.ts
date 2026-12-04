import { readFileSync } from "node:fs";
import { join } from "node:path";

/** The `templates` group's version, from `package.json` in the templates folder. Throws when it is missing or has no version. */
export function templatesVersion(templatesDir: string): string {
	const path = join(templatesDir, "package.json");
	let version: unknown;
	try {
		version = (JSON.parse(readFileSync(path, "utf8")) as { version?: unknown }).version;
	} catch (err) {
		throw new Error(`cannot read the templates version from ${path}`, { cause: err });
	}
	if (typeof version !== "string" || version === "") throw new Error(`${path} has no version`);
	return version;
}
