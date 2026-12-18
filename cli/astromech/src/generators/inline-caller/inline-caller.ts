import { workflowFile, WORKFLOWS } from "@theholocron/ci";

import { inlineWorkflow } from "../inline-workflow/index.js";

/**
 * The thin caller of a task as one standalone workflow (`inline: true`, #3368): finds the reusable the caller's `uses:`
 * names and merges the two with {@link inlineWorkflow}.
 *
 * @param caller - The thin caller's text.
 * @param key - The task's workflow key, for the error.
 * @throws When the caller names no hosted reusable workflow.
 */
export function inlineCaller(caller: string, key: string): string {
	const file = /^\s+uses: [^\s]+\/\.github\/workflows\/([^@\s]+)@/m.exec(caller)?.[1];
	const id =
		file === undefined ? undefined : Object.keys(WORKFLOWS).find((candidate) => workflowFile(candidate) === file);
	if (file === undefined || id === undefined) {
		throw new Error(`inline: the caller of ${key} names no reusable workflow Holocron hosts`);
	}
	return inlineWorkflow(caller, WORKFLOWS[id], file);
}
