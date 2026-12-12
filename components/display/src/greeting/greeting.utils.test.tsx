import { describe, expect, it } from "vitest";

import { formatGreeting } from "./greeting.utils";

describe("formatGreeting", () => {
	it("title-cases both words", () => {
		expect(formatGreeting("have a great", "morning")).toBe("Have a Great Morning");
	});
});
