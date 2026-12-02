import type { DiscussionPatch, DiscussionPost } from "../../plugin/index.js";
import type { RenderedPullRequest } from "../../pull-request-post/index.js";

/** What {@link planPullRequestPost} compares. */
export interface PlanPullRequestPostInput {
	/** What the post must look like, from `renderPullRequest()`. */
	rendered: RenderedPullRequest;
	/** Whether the pull request is closed or merged, so its post must be archived and locked. */
	closed: boolean;
	/** The post as it is now. */
	post: DiscussionPost;
	/**
	 * The text of the post's first message without its footer; `undefined` when it could not be read (a thread past one
	 * read of messages), which leaves the text alone.
	 */
	firstBody?: string;
}

/** What has to change for a pull request's post to be right. */
export interface PullRequestPostPlan {
	/** One phrase for each fix, as a row shows it; empty when the post is already right. */
	steps: string[];
	/** The patch for `Notifications.updateDiscussion`: only what differs. */
	patch: DiscussionPatch;
}
