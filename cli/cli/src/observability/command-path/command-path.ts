import { COMMAND_CONTEXTS } from "../../commands/contexts/index.js";

/** The first word of every command Holocron has. */
const VERBS = new Set(Object.keys(COMMAND_CONTEXTS).map((name) => name.split(" ")[0]));

/** A command word as the commands spell it: lower-case letters, digits and dashes. A number, a path or a value is not one. */
const COMMAND_WORD = /^[a-z][a-z0-9-]*$/;

/** The most words a command path has (`probe docs coverage`). */
const MAX_WORDS = 3;

/**
 * The command path to record (`sync specs`, `start work`) from yargs' `argv._`. Only the words that are spelled like a
 * command's own are kept, up to three, and the first must be a command Holocron knows, so a positional or a value that
 * ends up in `argv._` is never recorded. Anything else is `unknown`.
 *
 * @param words - `argv._`.
 */
export function commandPath(words: readonly (string | number)[]): string {
	const path: string[] = [];
	for (const word of words.slice(0, MAX_WORDS)) {
		if (typeof word !== "string" || !COMMAND_WORD.test(word)) break;
		path.push(word);
	}
	return path.length > 0 && VERBS.has(path[0]) ? path.join(" ") : "unknown";
}
