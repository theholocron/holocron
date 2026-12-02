import { execFileSync } from "node:child_process";

import type { ReleaseChange, ReleaseGit } from "./release-changes.type.js";

const FIELD = "\u001f";
const RECORD = "\u001e";

/** The real `git`. */
const runGit: ReleaseGit = (cwd, args) =>
	execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });

/** A subject that is not a change worth announcing: the release bot's own commit. */
const RELEASE_COMMIT = /^chore\(release\)/i;
/** A ticket reference line of a commit body: `Closes #1`, `Refs #2, #3`. Only these lines are read from a body. */
const REFERENCE_LINE = /^(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?|refs?)\b[:\s]+(.*)$/i;
const TRAILING_PR = /\s*\(#(\d+)\)\s*$/;

/**
 * The changes of a release, newest first: each non-merge commit of `from..to` as its subject and the ticket numbers
 * it names (a trailing `(#123)` in the subject, and `Closes`/`Fixes`/`Resolves`/`Refs #N` lines of the body; nothing
 * else of the body is read). The release commits (`chore(release)`) are left out. Local git only, so it needs no
 * network call. With no `from` (a first release), or when git cannot read the range, there are no changes.
 *
 * @param cwd - The repository root.
 * @param from - The commit the release started from.
 * @param to - The release commit.
 * @param git - Runs git; tests pass a fake.
 */
export function releaseChanges(
	cwd: string,
	from: string | undefined,
	to: string,
	git: ReleaseGit = runGit
): ReleaseChange[] {
	if (!from) return [];
	let out: string;
	try {
		out = git(cwd, ["log", "--no-merges", `--format=%s${FIELD}%b${RECORD}`, `${from}..${to}`]);
	} catch {
		return [];
	}
	const changes: ReleaseChange[] = [];
	for (const record of out.split(RECORD)) {
		const [rawSubject = "", body = ""] = record.split(FIELD);
		let subject = rawSubject.trim();
		if (!subject || RELEASE_COMMIT.test(subject)) continue;
		const issues: number[] = [];
		const pr = TRAILING_PR.exec(subject);
		if (pr) {
			subject = subject.slice(0, pr.index);
			issues.push(Number(pr[1]));
		}
		for (const line of body.split("\n")) {
			const refs = REFERENCE_LINE.exec(line.trim());
			if (!refs) continue;
			for (const m of refs[1].matchAll(/#(\d+)/g)) issues.push(Number(m[1]));
		}
		changes.push({ subject, issues: [...new Set(issues)] });
	}
	return changes;
}
