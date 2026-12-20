import { createHash } from "node:crypto";

/**
 * A git branch name as one DNS label's worth of text: lowercase, every run of characters outside `a-z0-9` made one `-`,
 * trimmed of `-`. A slug longer than `max` is cut and ends in `-` and eight hex digits of the branch's SHA-1, so two
 * long branches that share a start stay apart. A branch with nothing usable in it is `branch`.
 *
 * @param branch - The branch name, such as `feat/Add-Login`.
 * @param max - The most characters the slug may have (at least 10).
 */
export function branchSlug(branch: string, max = 63): string {
	const slug =
		branch
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, "-")
			.replace(/^-+|-+$/g, "") || "branch";
	if (slug.length <= max) return slug;
	const hash = createHash("sha1").update(branch).digest("hex").slice(0, 8);
	return `${slug.slice(0, max - 9).replace(/-+$/, "")}-${hash}`;
}
