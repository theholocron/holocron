import type { ReleaseChange } from "../release-changes/index.js";

/**
 * One change as a list item: its subject (type, scope and emoji kept) and a link per ticket,
 * `- feat(cli): add x [#1](<https://github.com/o/r/issues/1>)`. Without a repository the numbers are plain text. An `@`
 * in the subject is broken so a commit message cannot mention anyone, Markdown characters are escaped so it cannot
 * make a link or format the line, and `://` is broken so a bare address is not made a link. Each ticket address is written `<...>`, which Discord shows
 * with no preview card.
 */
export function changeLine(change: ReleaseChange, repo: string | undefined): string {
	const subject = change.subject
		.replaceAll("@", "@\u200b")
		.replaceAll("://", ":\u200b//")
		.replace(/[\\[\]*_~`|<>]/g, "\\$&");
	const tickets = change.issues.map((n) => (repo ? `[#${n}](<https://github.com/${repo}/issues/${n}>)` : `#${n}`));
	return ["-", subject, ...tickets].join(" ");
}
