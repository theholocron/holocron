import { afterEach, describe, expect, it, vi } from "vitest";

import { pushToLogTap, setLogTap } from "./log-tap.js";

describe("log tap", () => {
	afterEach(() => setLogTap(undefined));

	it("hands a line to the tap until it is removed", () => {
		const tap = vi.fn();
		setLogTap(tap);
		pushToLogTap("a");
		setLogTap(undefined);
		pushToLogTap("b");
		expect(tap.mock.calls).toEqual([["a"]]);
	});

	it("ignores a tap that throws", () => {
		setLogTap(() => {
			throw new Error("boom");
		});
		expect(() => pushToLogTap("a")).not.toThrow();
	});
});
