import { readFileSync } from "node:fs";
import { relative, sep } from "node:path";

import { walkFilesSync } from "@theholocron/fs-utils";

/**
 * Every file of one template folder as `path from the folder -> text`, with `/` separators. `.git` and
 * `node_modules` are not entered. A file with a NUL byte is binary and throws: the `source` capability writes text, so
 * publishing it would corrupt it.
 */
export function templateFiles(dir: string): Record<string, string> {
	const files: Record<string, string> = {};
	for (const full of walkFilesSync(dir)) {
		const path = relative(dir, full).split(sep).join("/");
		const bytes = readFileSync(full);
		if (bytes.includes(0)) throw new Error(`${path} is a binary file; templates publish text files only`);
		files[path] = bytes.toString("utf8");
	}
	return files;
}
