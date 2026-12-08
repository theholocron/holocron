import { createHash } from "node:crypto";

import { issueRef } from "../work-branch/index.js";

/** How many hex characters of the hash end the folder name. */
const HASH_LENGTH = 6;

/**
 * The folder name of a piece of work's worktree, `<slug>-<hash>`. The hash is the first 6 hex characters of a SHA-256
 * over the issue and the title the slug was made from, so the same issue and title always give the same folder and two
 * issues whose slugs match (the slug is cut at 40 characters) never do. The issue is its number (`#12` and `12` are
 * one issue), or the trimmed key when it has none.
 */
export function worktreeName(slug: string, key: string, title: string): string {
	const issue = issueRef(key) ?? key.trim();
	const hash = createHash("sha256").update(`${issue}\n${title}`).digest("hex").slice(0, HASH_LENGTH);
	return `${slug}-${hash}`;
}
