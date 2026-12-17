import { describe, expect, it } from "vitest";

import { declaredStatuses } from "./declared-statuses.js";

describe("declaredStatuses", () => {
	it("is undefined for a file with no coverage block", () => {
		expect(declaredStatuses("codecov:\n  require_ci_to_pass: true\n")).toBeUndefined();
	});

	it("is undefined when coverage has no status block", () => {
		expect(declaredStatuses("coverage:\n  precision: 2\n")).toBeUndefined();
	});

	it("skips a line whose key is empty", () => {
		expect(
			declaredStatuses("coverage:\n  status:\n    : x\n    project:\n      default:\n        target: auto\n")
		).toEqual({ project: [{ name: "default", informational: false }] });
	});

	it("is undefined when status is empty", () => {
		expect(declaredStatuses("coverage:\n  status:\ncomment:\n  layout: x\n")).toBeUndefined();
	});

	it("is undefined when status declares neither project nor patch", () => {
		expect(declaredStatuses("coverage:\n  status:\n    changes: off\n")).toBeUndefined();
	});

	it("reads the blocks of project and patch, with comments and flags lists ignored", () => {
		const yaml = [
			"coverage:",
			"  precision: 2",
			"  status:",
			"    project:",
			"      default:",
			"        # a comment",
			"        flags:",
			"          - a",
			"        target: auto # trailing",
			"      documentation:",
			"        target: auto",
			"    patch:",
			"      default:",
			"        target: 80%",
			"        informational: true",
			"comment:",
			"  layout: x",
			"",
		].join("\n");
		expect(declaredStatuses(yaml)).toEqual({
			project: [
				{ name: "default", informational: false },
				{ name: "documentation", informational: false },
			],
			patch: [{ name: "default", informational: true }],
		});
	});

	it("reads a kind that is switched off, and one written as a bare scalar that is not", () => {
		expect(declaredStatuses("coverage:\n  status:\n    project: off\n    patch: false\n")).toEqual({
			project: "off",
			patch: "off",
		});
		expect(declaredStatuses("coverage:\n  status:\n    project: auto\n")).toEqual({
			project: [{ name: "default", informational: false }],
		});
	});

	it("handles Windows line endings and quoted names", () => {
		expect(
			declaredStatuses('coverage:\r\n  status:\r\n    project:\r\n      "web":\r\n        target: auto\r\n')
		).toEqual({
			project: [{ name: "web", informational: false }],
		});
	});

	it("ignores lines that are not keys inside a block", () => {
		expect(
			declaredStatuses("coverage:\n  status:\n    project:\n      default:\n        flags:\n          - a\n")
		).toEqual({
			project: [{ name: "default", informational: false }],
		});
		expect(declaredStatuses("coverage:\n  status:\n    - 1\n    project:\n      - x\n")).toEqual({
			project: [],
		});
	});
});
