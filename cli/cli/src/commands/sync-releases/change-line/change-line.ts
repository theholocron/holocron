import type { ReleaseChange } from "../release-changes/index.js";

/**
 * One change as a list item: its subject (type, scope and emoji kept) and a link per ticket,
 * `- feat(cli): add x [#1](https://github.com/o/r/issues/1)`. Without a repository the numbers are plain text. An `@`
 * in the subject is broken so a commit message cannot mention anyone.
 */
export function changeLine(change: ReleaseChange, repo: string | undefined): string {
	const subject = change.subject.replaceAll("@", "@​");
	const tickets = change.issues.map((n) => (repo ? `[#${n}](https://github.com/${repo}/issues/${n})` : `#${n}`));
	return ["-", subject, ...tickets].join(" ");
}
