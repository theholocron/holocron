import { describe, expect, it } from "vitest";

import { viewLink } from "./view-link.js";

describe("viewLink", () => {
	it("url-encodes the filter into the Issues page search", () => {
		expect(viewLink("theholocron", "holocron", "is:issue state:open -type:Epic sort:updated-desc")).toBe(
			"https://github.com/theholocron/holocron/issues?q=is%3Aissue%20state%3Aopen%20-type%3AEpic%20sort%3Aupdated-desc"
		);
	});

	it("encodes the @ of assignee:@me", () => {
		expect(viewLink("o", "r", "assignee:@me")).toBe("https://github.com/o/r/issues?q=assignee%3A%40me");
	});
});
