import type { IdeaRecord } from "../../../../plugin/index.js";
import type { IssueTitle } from "./issue-title.type.js";

/** The Conventional Commits types a note's `type:` may name. */
export const CONVENTIONAL_TYPES = [
	"feat",
	"fix",
	"docs",
	"style",
	"refactor",
	"perf",
	"test",
	"build",
	"ci",
	"chore",
	"revert",
] as const;

/** The type used when a note names none. */
const DEFAULT_TYPE = "feat";

const PREFIXED = new RegExp(`^(${CONVENTIONAL_TYPES.join("|")})(\\([^()\\s]+\\))?!?:\\s`);
const SCOPE = /^[a-z0-9][a-z0-9._/-]*$/i;

/**
 * The issue title for an idea: its heading as a Conventional Commits title, `type(scope): text`. The type and scope are
 * the note's `type:` and `scope:` properties (default type `feat`, no scope). A heading that already starts with a
 * conventional prefix is left as it is. An unknown `type:` (or a `scope:` with characters a scope cannot hold) is a
 * problem, so the note is not filed.
 */
export function issueTitle(idea: Pick<IdeaRecord, "title" | "type" | "scope">): IssueTitle {
	const type = idea.type ?? DEFAULT_TYPE;
	if (!(CONVENTIONAL_TYPES as readonly string[]).includes(type)) {
		return {
			ok: false,
			problem: `unknown \`type: ${type}\`; use one of ${CONVENTIONAL_TYPES.join(", ")}. Nothing was filed`,
		};
	}
	if (idea.scope !== undefined && !SCOPE.test(idea.scope)) {
		return {
			ok: false,
			problem: `\`scope: ${idea.scope}\` is not a scope (letters, digits, \`.\`, \`_\`, \`/\` and \`-\`). Nothing was filed`,
		};
	}
	if (PREFIXED.test(idea.title)) return { ok: true, title: idea.title };
	return { ok: true, title: `${type}${idea.scope === undefined ? "" : `(${idea.scope})`}: ${idea.title}` };
}
