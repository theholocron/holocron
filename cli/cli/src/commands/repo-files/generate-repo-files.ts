import { generateActionlintFiles } from "./generate-actionlint-files.js";
import { generateAgentFiles } from "./generate-agent-files.js";
import { generateClaudeFiles } from "./generate-claude-files.js";
import { generateConfigFiles } from "./generate-config-files.js";
import { generateFlagFiles } from "./generate-flag-files.js";
import { generatePrettierFiles } from "./generate-prettier-files.js";
import { generatePrivateDirFiles } from "./generate-private-dir-files.js";
import { generateTurboFiles } from "./generate-turbo-files.js";
import { generateWorkflowFiles } from "./generate-workflow-files.js";
import type { RepoFileEntry, RepoFilesInput } from "./repo-files.type.js";

/**
 * Every file `holocron setup` writes to disk from the config alone, in the order it writes them: the thin-caller
 * workflows, `.github/actionlint.yaml` where a caller carries `cache-mode:`, the config files, the agent instructions block, `.claude/settings.json` (only when `agent: ["claude", { dcg: true }]` opts in), the private directory (`.holocron/.private/.gitkeep` and its `.gitignore` block), then
 * `turbo.json` and its follow-up edits, then the root `package.json`'s Prettier key when the repo has no Prettier config (#3335). No provider and no network, so a job without
 * a token can produce them, and `sync` takes the files it shares from here too. What setup reads from a provider
 * (CODEOWNERS, which needs the org, the installed skills, the agent prompts) is not here.
 */
export async function generateRepoFiles(input: RepoFilesInput): Promise<RepoFileEntry[]> {
	const workflows = generateWorkflowFiles(input);
	const turbo = await generateTurboFiles(input);
	// The turbo step may already have edited the root package.json in this run; the prettier edit builds on that text.
	const edited = [...turbo].reverse().find((e) => e.kind === "file" && e.path === "package.json");
	const prettier = await generatePrettierFiles(input, edited?.kind === "file" ? edited.content : undefined);
	return [
		...workflows,
		...generateActionlintFiles(workflows),
		...generateConfigFiles(input),
		...(await generateAgentFiles(input)),
		...(await generateClaudeFiles(input)),
		...(await generatePrivateDirFiles(input)),
		...turbo,
		...prettier,
		...generateFlagFiles(input),
	];
}
