import { existsSync } from "node:fs";
import { join } from "node:path";

import { loadPrettier } from "../load-prettier/index.js";
import type { FormatGeneratedTextInput } from "./format-generated-text.type.js";

/**
 * Generated paths that are a merge into a file a person also writes (the agent instructions around the generated block,
 * the manifest, the workspace file, the ignore file, the Claude settings). They are never reformatted: that would
 * rewrite the repo's own lines.
 */
const MERGED_PATHS = new Set([
	"AGENTS.md",
	"CLAUDE.md",
	"package.json",
	"pnpm-workspace.yaml",
	".gitignore",
	".claude/settings.json",
]);

/**
 * `content` laid out the way the repo's own Prettier (`prettier --check`) lays it out: the Prettier the repo resolves,
 * with the config and `.editorconfig` that apply to `path` (overrides included). The text comes back unchanged when
 * the file is a merge into a hand-written one, is marked `# HAND-MAINTAINED`, is in the repo's `.prettierignore` or
 * `.gitignore`, has no Prettier parser, when the repo has no Prettier, or when Prettier cannot format it: nothing
 * here may fail a command, so the generator's own output is the fallback. The same input gives the same output.
 */
export async function formatGeneratedText({ root, path, content }: FormatGeneratedTextInput): Promise<string> {
	if (MERGED_PATHS.has(path) || /^# HAND-MAINTAINED/.test(content)) return content;
	const prettier = loadPrettier(root);
	if (prettier === null) return content;
	try {
		const filepath = join(root, path);
		const ignorePath = [".gitignore", ".prettierignore"].map((name) => join(root, name)).filter(existsSync);
		const info = await prettier.getFileInfo(filepath, { ignorePath, withNodeModules: false });
		if (info.ignored || info.inferredParser === null) return content;
		const options = (await prettier.resolveConfig(filepath, { editorconfig: true })) ?? {};
		return await prettier.format(content, { ...options, filepath });
	} catch {
		return content;
	}
}
