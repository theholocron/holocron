import type { DiscussionPatch } from "../../plugin/index.js";
import type { PlanPullRequestPostInput, PullRequestPostPlan } from "./plan-pull-request-post.type.js";

/** The age in the summary's second line (`opened 5 minutes ago`), which changes by the minute and so is not a difference. */
const AGE = /, opened (?:just now|\d+ (?:minute|hour|day)s? ago)/;

/** Whether the first message's text must be written again: it differs, apart from the age and a cut made to fit Discord's limit. */
function bodyDiffers(existing: string | undefined, wanted: string): boolean {
	if (existing === undefined) return false;
	const had = existing.replace(AGE, ", opened");
	const want = wanted.replace(AGE, ", opened");
	if (had === want) return false;
	// The provider cuts a long first message to the limit and ends it with an ellipsis.
	return !(had.endsWith("…") && want.startsWith(had.slice(0, -1)));
}

/**
 * What a pull request's post needs: its tag (set back when a person changed it: Discord never sets a pull request's
 * state), its title, the text of its first message and whether it is archived. Pure, and the one comparison
 * `holocron sync prs` uses. Messages the feed appends (the CI and lifecycle lines) are never part of it.
 */
export function planPullRequestPost(input: PlanPullRequestPostInput): PullRequestPostPlan {
	const { rendered, post } = input;
	const steps: string[] = [];
	const patch: DiscussionPatch = {};
	if (post.state !== rendered.tag) {
		steps.push(
			post.state === undefined
				? `tag set to \`${rendered.tag}\``
				: `tag set back to \`${rendered.tag}\` (was \`${post.state}\`)`
		);
		patch.state = rendered.tag;
	}
	if (post.title !== undefined && post.title !== rendered.title) {
		steps.push("title updated");
		patch.title = rendered.title;
	}
	if (bodyDiffers(input.firstBody, rendered.body)) {
		steps.push("first message updated");
		patch.body = rendered.body;
	}
	if ((post.closed ?? false) !== input.closed) {
		steps.push(input.closed ? "archived and locked" : "opened again");
		patch.closed = input.closed;
	}
	return { steps, patch };
}
