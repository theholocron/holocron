/**
 * The project slug that `.circleci/info.yml` records, the file CircleCI's own tooling writes to say which project a
 * folder belongs to. Only `project.slug` is read, so the file needs no YAML library (#3183).
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";

/** The `slug` under the top-level `project:` key, or `undefined` when the text has none. */
export function parseInfoSlug(text: string): string | undefined {
	let inProject = false;
	for (const line of text.split(/\r?\n/)) {
		if (/^\S/.test(line)) {
			inProject = /^project:\s*(#.*)?$/.test(line);
			continue;
		}
		if (!inProject) continue;
		const value = /^\s+slug:\s*(["']?)([^"'#\s]+)\1\s*(#.*)?$/.exec(line)?.[2];
		if (value !== undefined) return value;
	}
	return undefined;
}

/** The slug in `<repoRoot>/.circleci/info.yml`; `undefined` with no root, no readable file or no slug in it. */
export function readInfoSlug(repoRoot: string | undefined): string | undefined {
	if (repoRoot === undefined) return undefined;
	let text: string;
	try {
		text = readFileSync(join(repoRoot, ".circleci", "info.yml"), "utf8");
	} catch {
		return undefined;
	}
	return parseInfoSlug(text);
}
