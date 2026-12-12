import { describe, expect, it } from "vitest";

import { toError } from "./add-button.utils";

describe("toError", () => {
	it("keeps an Error and wraps anything else", () => {
		const error = new Error("boom");

		expect(toError(error)).toBe(error);
		expect(toError("nope").message).toBe("nope");
	});
});
