import type { Analytics } from "@theholocron/cli";
import type { FullStoryClient } from "@theholocron/fullstory-client";

import { orgLabel } from "../data-center.js";

/** The `analytics` capability for FullStory: names the env keys the browser snippet reads and proves the API key. */
export class FullStoryAnalytics implements Analytics {
	/** The capability key, always `analytics`. */
	readonly key = "analytics" as const;
	/** The provider name, `fullstory`. */
	readonly providerName = "fullstory";

	constructor(
		private readonly client: () => FullStoryClient,
		private readonly token: () => string
	) {}

	/** Names the one value the browser snippet needs: the organization id (FullStory's `_fs_org`). It is a public id, not a secret. */
	async describe() {
		return {
			provider: "fullstory",
			envKeys: ["NEXT_PUBLIC_FULLSTORY_ORG_ID"],
		};
	}

	/**
	 * Proves the API key by reading the organization's quotas. FullStory's API has no call that returns an organization
	 * name, so `org` is `fullstory (<data center>)`. There is no `ensureProject`: FullStory has no project to create,
	 * an organization is made in its app and the browser snippet is keyed by the organization id.
	 */
	async whoami() {
		await this.client().organization.quotas();
		return { org: orgLabel(this.token()) };
	}
}
