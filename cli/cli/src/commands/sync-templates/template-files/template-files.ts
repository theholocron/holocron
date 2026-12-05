import { lstatSync, readdirSync, readFileSync, readlinkSync } from "node:fs";
import { join } from "node:path";

import type { TemplateFile } from "./template-files.type.js";

/** Folders a template never publishes, wherever they are. */
const SKIPPED = new Set([".git", "node_modules"]);

/**
 * Every file and symbolic link of one template folder, sorted by path (`/` separators). A regular file keeps its
 * bytes (binary files too) and its execute bit (`100755` when the owner can execute it); a symbolic link is listed
 * as a `120000` entry whose content is its target and is never followed. `.git` and `node_modules` are not entered.
 */
export function templateFiles(dir: string): TemplateFile[] {
	const files: TemplateFile[] = [];
	const walk = (folder: string, prefix: string): void => {
		for (const entry of readdirSync(folder, { withFileTypes: true })) {
			const full = join(folder, entry.name);
			const path = `${prefix}${entry.name}`;
			const stat = lstatSync(full);
			if (stat.isSymbolicLink()) {
				files.push({ path, mode: "120000", content: Buffer.from(readlinkSync(full)) });
			} else if (stat.isDirectory()) {
				if (!SKIPPED.has(entry.name)) walk(full, `${path}/`);
			} else if (stat.isFile()) {
				files.push({ path, mode: stat.mode & 0o100 ? "100755" : "100644", content: readFileSync(full) });
			}
		}
	};
	walk(dir, "");
	return files.sort((a, b) => Number(a.path > b.path) - Number(a.path < b.path));
}
