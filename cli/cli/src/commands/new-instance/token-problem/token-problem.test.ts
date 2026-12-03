import { describe, expect, it } from "vitest";

import { tokenProblem } from "./token-problem.js";

describe("tokenProblem", () => {
	it("names the page, what the token needs, what it must not have and whose rules those are", () => {
		expect(
			tokenProblem({
				name: "T",
				declared: true,
				page: "https://example.dev/tokens",
				required: ["read", "write"],
				absent: ["admin"],
				from: "prod",
			})
		).toBe(
			"T: make it at https://example.dev/tokens; it needs read, write; it must not have admin (the prod layer's rules)"
		);
	});

	it("says a plugin names no page, and leaves out the empty parts", () => {
		expect(tokenProblem({ name: "T", declared: true, required: [], absent: [] })).toBe(
			"T: its plugin names no page to make it at"
		);
	});

	it("says a token no plugin declares is made where it comes from", () => {
		expect(tokenProblem({ name: "T", declared: false, required: [], absent: [] })).toBe(
			"T: no plugin declares it, so make it where it comes from"
		);
	});
});
