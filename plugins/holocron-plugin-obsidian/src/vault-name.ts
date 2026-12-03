import { basename, dirname } from "node:path";

import type { IdeasIo } from "./ideas-io.type.js";

/**
 * The name of the Obsidian vault the notes folder belongs to, for an issue's footer: the configured `vault` option when
 * there is one, else the name of the nearest folder at or above `dir` that holds an `.obsidian` folder (Obsidian's own
 * mark of a vault root). Only a folder's own name is ever returned, never a path, and the home folder has no name
 * (it would be the person's user name). `undefined` when no vault can be found.
 *
 * @param io - The disk.
 * @param dir - The notes folder.
 * @param configured - The provider's `vault` option, a single folder name.
 * @returns The vault's name, or `undefined`.
 */
export function vaultName(io: IdeasIo, dir: string, configured?: string): string | undefined {
	if (configured !== undefined) return configured;
	let current = dir;
	for (;;) {
		const entries = io.readDir(current);
		if (entries?.some((entry) => entry.directory && entry.name === ".obsidian")) {
			return current === io.home() ? undefined : basename(current);
		}
		const parent = dirname(current);
		if (parent === current) return undefined;
		current = parent;
	}
}
