import { describe, expect, it } from "vitest";

import { formatLogLine } from "./format-log-line.js";

describe("formatLogLine", () => {
	it("is the level and the message of a bare string", () => {
		expect(formatLogLine("info", "synced")).toBe("[info] synced");
	});

	it("adds the numeric fields by name and leaves every other value out", () => {
		const line = formatLogLine(
			"warn",
			{ count: 3, status: 200, branch: "secret-branch", nested: { a: 1 }, nan: NaN },
			"opened"
		);
		expect(line).toBe("[warn] opened (count=3, status=200)");
	});

	it("names at most six fields and cleans their names", () => {
		const context = Object.fromEntries(["a b", "c", "d", "e", "f", "g", "h"].map((k, i) => [k, i]));
		expect(formatLogLine("error", context, "m")).toBe("[error] m (a_b=0, c=1, d=2, e=3, f=4, g=5)");
	});

	it("scrubs token shapes, joins lines and cuts a long message", () => {
		const line = formatLogLine("info", `token ghp_${"a".repeat(36)}\nsecond   line ${"x".repeat(400)}`);
		expect(line).not.toContain("ghp_a");
		expect(line).not.toContain("\n");
		expect((line ?? "").length).toBeLessThan(320);
	});

	it("is nothing for a call with no message, a blank one, or the command_run event", () => {
		expect(formatLogLine("info", { a: 1 })).toBeUndefined();
		expect(formatLogLine("info", "  ")).toBeUndefined();
		expect(formatLogLine("info", { event: "command_run", exit_code: 0 }, "command run")).toBeUndefined();
	});
});
