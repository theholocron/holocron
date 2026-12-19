import type { ReleaseLineState } from "../check-release.type.js";
import type { LineStateInput } from "./line-state.type.js";

/**
 * Where a release line is. An active job is `pending` and a failed one `failed`, whatever else is true. A newest tag
 * that npm never received is `failed` (the wedge `doctor releases` names), and one npm may still be receiving is
 * `pending`. With no commit that counts the line is `released` when the latest run cut its newest tag and
 * `nothing` otherwise; with commits that count it is `skipped` when the run saw them all and finished green without
 * cutting a release, and `not started` otherwise.
 */
export function lineState(input: LineStateInput): ReleaseLineState {
	if (input.job === "active") return "pending";
	if (input.job === "failed") return "failed";
	if (input.npm?.state === "wedged") return "failed";
	if (input.npm?.state === "pending") return "pending";
	if (input.counting === 0) {
		const cut =
			input.lastTag?.createdAt !== undefined &&
			input.run !== undefined &&
			input.lastTag.createdAt >= input.run.startedAt;
		return cut ? "released" : "nothing";
	}
	return input.job === "success" && input.run?.sawAll() ? "skipped" : "not started";
}
