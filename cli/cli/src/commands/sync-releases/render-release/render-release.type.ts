import type { ReleaseChange } from "../release-changes/index.js";
import type { ReleasedPackage } from "../released-packages/index.js";

/** What {@link renderRelease} needs. */
export interface RenderReleaseInput {
	/** The release's id: its tag, or the two commits. */
	id: string;
	/** The release's tag, when it has one; the message then links its GitHub release. */
	tag?: string;
	/** `owner/name`, for the link. */
	repo?: string;
	/** What the release published. */
	packages: readonly ReleasedPackage[];
	/** What changed, newest first; the message lists the first eight. None leaves the message as it was. */
	changes?: readonly ReleaseChange[];
}

/** A release as it is posted. */
export interface RenderedRelease {
	/** The channel message: the headline, the link and the marker last. */
	message: string;
	/** The thread's name. */
	threadName: string;
	/** One Markdown list item per package, linking to the version's page on npm. */
	lines: string[];
}
