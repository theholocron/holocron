import { describe, expect, it } from "vitest";

import { printCiRequest } from "./print-ci-request.js";

const lines = (body: unknown) => {
	const out: string[] = [];
	printCiRequest(
		{ method: "DELETE", url: "https://x.invalid/a", headers: { accept: "application/json" }, body },
		(l) => out.push(l)
	);
	return out;
};

describe("printCiRequest", () => {
	it("prints the method, the address and the headers, and no body when there is none", () => {
		expect(lines(undefined)).toEqual([
			"Would send:",
			"  DELETE https://x.invalid/a",
			"  accept: application/json",
			"",
		]);
	});

	it("prints the body as JSON", () => {
		expect(lines({ name: "A" }).slice(4)).toEqual(["  {", '    "name": "A"', "  }", ""]);
	});
});
