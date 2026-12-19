import type { GitTag } from "@theholocron/astromech";

import type { LineTag, ReleaseCommit, ReleaseLineSpec } from "../check-release.type.js";
import type { Bump } from "../commit-bump/index.js";

/** What {@link planLine} reads. */
export interface PlanLineInput {
	/** The line to plan. */
	spec: ReleaseLineSpec;
	/** The folder of every version group, so the repo-wide line can leave them out. */
	groups: readonly string[];
	/** Every git tag of the repository. */
	tags: readonly GitTag[];
	/** The channel the branch releases on: `latest` for `main`, a prerelease identifier (`alpha`) for its branch. */
	channel: string;
	/** Reads the commits of `<lastTag>..<tip>` (the whole history with no tag), newest first. */
	commitsSince(lastTag: string | undefined): readonly ReleaseCommit[];
}

/** What a line would release if it ran now. */
export interface LinePlan {
	/** The newest tag of the line on the channel, if there is one. */
	lastTag?: LineTag;
	/** The commits since it that count toward a release, newest first. */
	counting: readonly ReleaseCommit[];
	/** The biggest bump among them. */
	bump?: Bump;
	/** The version the release will have; only known for the `latest` channel, where it is a plain bump. */
	nextVersion?: string;
}
