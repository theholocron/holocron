import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { formatJson } from "@theholocron/astromech";
import { errorMessage } from "@theholocron/misc-utils";

import type { FailedRepoFile, GeneratedRepoFile, RepoFilesInput } from "./repo-files.type.js";
import { withDcgHook } from "./with-dcg-hook.js";
import { withDenyRead } from "./with-deny-read.js";

export const CLAUDE_SETTINGS_FILE = ".claude/settings.json";

/**
 * `.claude/settings.json` for a repo whose config opts in with `agent: ["claude", { dcg: true }]` (the `dcg` `PreToolUse`
 * hook on Bash calls), `denyRead: [...]` (a `Read(<path>)` rule in `permissions.deny` for each path, spec
 * `tech-agent-secrets`) or both. The file already on disk is merged, so a repo's own `permissions` and hooks are kept; the
 * same bytes come out of `setup` and `sync`, and `probe generated check` fails when the hook or a rule is missing. A repo
 * that opts in to neither gets nothing (no step, no file), so the repos that never used it are unchanged. A file that is
 * not valid JSON, or has a shape that cannot hold what is asked, is a failed step naming the file; it is never
 * overwritten.
 */
export async function generateClaudeFiles(input: RepoFilesInput): Promise<(GeneratedRepoFile | FailedRepoFile)[]> {
	const options = input.loaded.resolved.agentOptions;
	const dcg = options?.dcg === true;
	const denyRead = options?.denyRead ?? [];
	if (!dcg && denyRead.length === 0) return [];
	const step = `write ${CLAUDE_SETTINGS_FILE}`;
	const text = await readFile(join(input.repoRoot, CLAUDE_SETTINGS_FILE), "utf8").catch(() => undefined);
	let existing: unknown = {};
	if (text !== undefined) {
		try {
			existing = JSON.parse(text);
		} catch {
			return [{ kind: "error", step, syncStep: step, message: `${CLAUDE_SETTINGS_FILE} is not valid JSON` }];
		}
	}
	try {
		const withHook = dcg ? withDcgHook(existing) : existing;
		const content = formatJson(denyRead.length > 0 ? withDenyRead(withHook, denyRead) : withHook);
		const note = [dcg ? "dcg PreToolUse hook" : undefined, denyRead.length > 0 ? "read deny rules" : undefined]
			.filter(Boolean)
			.join(", ");
		return [{ kind: "file", path: CLAUDE_SETTINGS_FILE, content, step, syncStep: step, note }];
	} catch (err) {
		return [{ kind: "error", step, syncStep: step, message: `${CLAUDE_SETTINGS_FILE}: ${errorMessage(err)}` }];
	}
}
