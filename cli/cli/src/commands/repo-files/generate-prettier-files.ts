import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { detectPrettierConfig, ensurePrettierConfig } from "../prettier-config/index.js";
import type { GeneratedRepoFile, RepoFilesInput, SkippedRepoFile } from "./repo-files.type.js";

const STEP = "add prettier config";

/**
 * The root `package.json` edit that gives a repo with no Prettier config Holocron's (`"prettier":
 * "@theholocron/prettier-config"` and the dependency, #3335). Holocron's config decides: the generated files are laid
 * out for it. A repo that has any config (the key, a `.prettierrc*`, a `prettier.config.*`) is left alone, whether or
 * not it extends ours (`doctor repo` reports that). `packageJson` is the text to edit when an earlier step has already
 * changed the file in the same run; with none the file is read. A checkout with no `package.json` has nothing to edit and no entry.
 */
export async function generatePrettierFiles(
	input: RepoFilesInput,
	packageJson?: string
): Promise<(GeneratedRepoFile | SkippedRepoFile)[]> {
	const skip = (message: string): SkippedRepoFile => ({ kind: "skip", step: STEP, syncStep: STEP, message });
	const raw = packageJson ?? (await readFile(join(input.repoRoot, "package.json"), "utf8").catch(() => null));
	if (raw === null) return [];
	const existing = await detectPrettierConfig(input.repoRoot, raw);
	if (existing.found) return [skip(`${existing.source} already sets a Prettier config`)];
	const workspaceYaml = await readFile(join(input.repoRoot, "pnpm-workspace.yaml"), "utf8").catch(() => "");
	const fix = ensurePrettierConfig(raw, workspaceYaml);
	if (!fix.changed) return [skip("already set")];
	return [{ kind: "file", path: "package.json", content: fix.content, step: STEP, syncStep: STEP }];
}
