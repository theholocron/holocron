import { createFullStoryClient } from "@theholocron/fullstory-client";
import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { FullStoryAnalytics } from "./analytics.js";

const BASE = "https://fullstory.test";
const QUOTAS = {
	session_quota: { usage: "1", limit: "10", period_start: "a", period_end: "b" },
	server_event_quota: { usage: "1", limit: "10", period_start: "a", period_end: "b" },
};

function makeAnalytics(key: string) {
	const { fetch, calls } = stubFetch([{ body: QUOTAS }]);
	const client = createFullStoryClient({ apiKey: key, baseUrl: BASE, fetch });
	return {
		analytics: new FullStoryAnalytics(
			() => client,
			() => key
		),
		calls,
	};
}

describe("FullStoryAnalytics", () => {
	it("has the analytics key and the fullstory provider name", () => {
		const { analytics } = makeAnalytics("k");
		expect(analytics.key).toBe("analytics");
		expect(analytics.providerName).toBe("fullstory");
	});

	it("describes the org id the browser snippet reads", async () => {
		const { analytics } = makeAnalytics("k");
		expect(await analytics.describe()).toEqual({
			provider: "fullstory",
			envKeys: ["NEXT_PUBLIC_FULLSTORY_ORG_ID"],
		});
	});

	it("has no ensureProject, because FullStory has no project to make", () => {
		const { analytics } = makeAnalytics("k");
		expect("ensureProject" in analytics).toBe(false);
	});

	it("whoami reads the quotas and labels the org with the key's data center", async () => {
		const { analytics, calls } = makeAnalytics("eu1.abc");
		expect(await analytics.whoami()).toEqual({ org: "fullstory (eu1)" });
		expect(calls[0]?.url).toBe(`${BASE}/v2/organization/quotas`);
	});

	it("whoami labels an older key with no data center prefix", async () => {
		const { analytics } = makeAnalytics("abc");
		expect(await analytics.whoami()).toEqual({ org: "fullstory" });
	});
});
