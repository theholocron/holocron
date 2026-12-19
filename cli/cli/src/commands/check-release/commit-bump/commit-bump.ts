export type Bump = "major" | "minor" | "patch";

/** A Conventional Commits subject: `type(scope)!: description`. A scan of known shape, no backtracking. */
const SUBJECT = /^([a-z]+)(?:\(([^()\n]*)\))?(!)?: /;

/**
 * What a commit releases, by the rules the org's semantic-release config uses (`@theholocron/semantic-release-config`):
 * `feat` a minor, `fix`, `perf`, `refactor` and `chore(deps)` a patch, and a breaking change (`!` or a
 * `BREAKING CHANGE:` line in the body) a major. Anything else releases nothing.
 */
export function commitBump(subject: string, body: string): Bump | undefined {
	const match = SUBJECT.exec(subject);
	if (!match) return undefined;
	const [, type, scope, bang] = match;
	const breaking = bang === "!" || body.split("\n").some((line) => /^BREAKING[ -]CHANGES?:/.test(line));
	if (breaking) return "major";
	if (type === "feat") return "minor";
	if (type === "fix" || type === "perf" || type === "refactor") return "patch";
	if (type === "chore" && scope === "deps") return "patch";
	return undefined;
}
