import { formatGeneratedText } from "../format-generated-text/index.js";
import type { RepoFileEntry } from "../repo-files/repo-files.type.js";

/**
 * The entries with each generated file's text formatted by the repo's own Prettier (`formatGeneratedText`), so a file
 * `setup` or `sync` writes passes the repo's `prettier --check` and the repo's formatting settings, not ours, decide
 * its quotes, widths and indentation. Skipped entries and error entries pass through. `root` is the checkout the files are
 * written into (the git root), which is not always the directory the config was loaded for.
 */
export async function formatGeneratedFiles<T extends RepoFileEntry>(entries: readonly T[], root: string): Promise<T[]> {
	return Promise.all(
		entries.map(async (entry) =>
			entry.kind === "file"
				? { ...entry, content: await formatGeneratedText({ root, path: entry.path, content: entry.content }) }
				: entry
		)
	);
}
