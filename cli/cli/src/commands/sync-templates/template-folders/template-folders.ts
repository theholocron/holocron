import { readdirSync } from "node:fs";

/**
 * The template types under `templates/`: its subfolders, sorted. A file beside them (`package.json` and `README.md`
 * are the group's own) is not a template, and neither is a folder named `node_modules` or one that starts with a dot.
 * An absent `templates/` folder is no templates.
 */
export function templateFolders(templatesDir: string): string[] {
	let entries;
	try {
		entries = readdirSync(templatesDir, { withFileTypes: true });
	} catch (err) {
		if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
		throw err;
	}
	return entries
		.filter((e) => e.isDirectory() && e.name !== "node_modules" && !e.name.startsWith("."))
		.map((e) => e.name)
		.sort();
}
