import { describe, expect, it } from "vitest";

import { firstMessageBody } from "./first-message-body.js";

describe("firstMessageBody", () => {
	it("returns the text before the footer of the key, whichever message holds it", () => {
		const messages = ["a ci line", "line one\nline two\n\n-# sync: o/r#1 | in review"];
		expect(firstMessageBody(messages, "o/r#1")).toBe("line one\nline two");
	});

	it("does not take another key's footer, and says so when no message has it", () => {
		expect(firstMessageBody(["text\n\n-# sync: o/r#10 | draft"], "o/r#1")).toBeUndefined();
		expect(firstMessageBody([], "o/r#1")).toBeUndefined();
	});
});
