import { resolveTaskName } from "../resolve-task-name/index.js";
import { SUITES } from "../suites/index.js";
import type { ResolvedWords } from "./resolve-words.type.js";

/**
 * Reads `holocron run <words…>` the way spec `ci-flat-task-vocabulary` describes: the words are joined with `:` and the
 * longest match against the registry wins, so `test unit` and `test:unit` are one call and `deploy preview` is
 * `deploy-preview`. Whatever is left is forwarded to the task (`test unit storybook` leaves `storybook`).
 */
export function resolveWords(words: string[]): ResolvedWords {
	for (let length = words.length; length > 0; length--) {
		const candidate = words.slice(0, length).join(":");
		const rest = words.slice(length);
		if (SUITES.includes(candidate)) return { kind: "suite", suite: candidate, rest };
		const id = resolveTaskName(candidate);
		if (id !== undefined) return { kind: "task", id, rest };
	}
	return { kind: "unknown" };
}
