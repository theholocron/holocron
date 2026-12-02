import { packageLine } from "../package-line/index.js";
import { releaseMarker } from "../release-marker/index.js";
import type { RenderedRelease, RenderReleaseInput } from "./render-release.type.js";

/** Discord's limit on a thread's name. */
const THREAD_NAME_LIMIT = 100;

/**
 * The text of a release's announcement: a message with the headline, the link to the GitHub release (when a tag and
 * the repository are known) and the marker last, a thread name, and one list item per package that links to the
 * version's page on npm. Chunking the lines to the provider's limit is the provider's job.
 */
export function renderRelease(input: RenderReleaseInput): RenderedRelease {
	const { id, tag, repo, packages } = input;
	const count = packages.length;
	const tags = [...new Set(packages.map((p) => p.distTag))].join(", ");
	const lines = [
		`**${tag ?? id}** released: ${count} package${count === 1 ? "" : "s"} on ${tags}`,
		...(tag && repo ? [`https://github.com/${repo}/releases/tag/${tag}`] : []),
		releaseMarker(id),
	];
	return {
		message: lines.join("\n"),
		threadName: (tag ?? id).slice(0, THREAD_NAME_LIMIT),
		lines: packages.map(packageLine),
	};
}
