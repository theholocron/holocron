import { changeLine } from "../change-line/index.js";
import { packageLine } from "../package-line/index.js";
import { releaseMarker } from "../release-marker/index.js";
import type { RenderedRelease, RenderReleaseInput } from "./render-release.type.js";

/** Discord's limit on a thread's name. */
const THREAD_NAME_LIMIT = 100;

/** Discord's limit on a message, and the most changes the blurb lists. */
const MESSAGE_LIMIT = 2000;
const MAX_CHANGES = 8;

/**
 * The text of a release's announcement: a message with the headline, the link to the GitHub release, written `<...>` so Discord shows no preview card (when a tag and
 * the repository are known) and the marker last, a thread name, and one list item per package that links to the
 * version's page on npm. With `changes`, up to eight of them follow the link (an `and N more` line when some are left
 * out or do not fit), and the whole message stays under Discord's 2,000 characters, cut on a line, never inside a link. Chunking the lines to the provider's limit is the provider's job.
 */
export function renderRelease(input: RenderReleaseInput): RenderedRelease {
	const { id, tag, repo, packages, changes = [] } = input;
	const count = packages.length;
	const tags = [...new Set(packages.map((p) => p.distTag))].join(", ");
	const head = [
		`**${tag ?? id}** released: ${count} package${count === 1 ? "" : "s"} on ${tags}`,
		...(tag && repo ? [`<https://github.com/${repo}/releases/tag/${tag}>`] : []),
	];
	const marker = releaseMarker(id);
	const candidates = changes.slice(0, MAX_CHANGES).map((c) => changeLine(c, repo));
	const build = (kept: number): string => {
		const left = changes.length - kept;
		return [...head, ...candidates.slice(0, kept), ...(left > 0 ? [`- and ${left} more`] : []), marker].join("\n");
	};
	let kept = 0;
	while (kept < candidates.length && build(kept + 1).length < MESSAGE_LIMIT) kept++;
	let message = build(kept);
	if (message.length >= MESSAGE_LIMIT) {
		// Even with no change the headline, link and marker do not fit (a very long tag): drop the link and cut the headline.
		const room = MESSAGE_LIMIT - marker.length - 2;
		message = [head[0]!.slice(0, room), marker].join("\n");
	}
	return {
		message,
		threadName: (tag ?? id).slice(0, THREAD_NAME_LIMIT),
		lines: packages.map(packageLine),
	};
}
