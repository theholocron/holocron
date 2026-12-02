import { describe, expect, it } from "vitest";

import { changeLine } from "./change-line.js";

describe("changeLine", () => {
	it("links each ticket", () => {
		expect(changeLine({ subject: "feat(cli): ✨ x", issues: [1, 2] }, "o/r")).toBe(
			"- feat(cli): ✨ x [#1](https://github.com/o/r/issues/1) [#2](https://github.com/o/r/issues/2)"
		);
	});
	it("shows a line with no ticket", () => {
		expect(changeLine({ subject: "fix: y", issues: [] }, "o/r")).toBe("- fix: y");
	});
	it("writes plain numbers with no repository", () => {
		expect(changeLine({ subject: "fix: y", issues: [3] }, undefined)).toBe("- fix: y #3");
	});
	it("breaks a mention", () => {
		expect(changeLine({ subject: "fix: @everyone", issues: [] }, "o/r")).toBe("- fix: @​everyone");
	});
});
