import type { ReleaseTagCheck } from "@theholocron/astromech";

import type { LineTag } from "../check-release.type.js";
import type { JobState } from "../job-state/index.js";

/** What {@link lineState} weighs. */
export interface LineStateInput {
	/** How many commits count toward a release of the line. */
	counting: number;
	/** The newest tag of the line on the channel. */
	lastTag?: LineTag;
	/** The tag against npm, for a line that publishes packages; `undefined` for a tag-only line. */
	npm?: ReleaseTagCheck;
	/** The latest release run: when it started (seconds since the epoch) and whether it saw every counting commit. */
	run?: { startedAt: number; sawAll(): boolean };
	/** What the run's job for the line is doing. */
	job: JobState;
}
