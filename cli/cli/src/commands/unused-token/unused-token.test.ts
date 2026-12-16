import { describe, expect, it } from "vitest";

import { unusedPermissionArgs, unusedToken } from "./unused-token.js";

describe("unusedToken", () => {
	it("skips nothing by default", () => {
		expect(unusedToken(undefined, "A")).toBeUndefined();
		expect(unusedToken({}, "A")).toBeUndefined();
		expect(unusedToken({ unusedTokens: { B: true } }, "A")).toBeUndefined();
	});

	it("reads true as the whole token with the default reason", () => {
		expect(unusedToken({ unusedTokens: { A: true } }, "A")).toEqual({
			reason: "not used by this repo",
			whole: true,
			permissions: [],
		});
	});

	it("reads a reason and a list of permissions", () => {
		expect(unusedToken({ unusedTokens: { A: { reason: "no pages" } } }, "A")).toMatchObject({
			reason: "no pages",
			whole: true,
		});
		expect(unusedToken({ unusedTokens: { A: { permissions: ["pages"] } } }, "A")).toEqual({
			reason: "not used by this repo",
			whole: false,
			permissions: ["pages"],
		});
	});
});

describe("unusedPermissionArgs", () => {
	it("is a flag only for a token that skips some permissions", () => {
		const doctor = { unusedTokens: { A: { permissions: ["pages", "dns"] }, B: true as const } };
		expect(unusedPermissionArgs(doctor, "A")).toEqual(["--unused-permissions", "pages,dns"]);
		expect(unusedPermissionArgs(doctor, "B")).toEqual([]);
		expect(unusedPermissionArgs(doctor, "C")).toEqual([]);
	});
});
