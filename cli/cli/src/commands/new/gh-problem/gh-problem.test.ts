import { describe, expect, it } from "vitest";

import type { GhResult } from "../new.type.js";
import { ghProblem } from "./gh-problem.js";

const seen: string[][] = [];
const gh = (version: GhResult, auth: GhResult) => (args: string[]) => {
	seen.push(args);
	return args[0] === "--version" ? version : auth;
};
const ok: GhResult = { status: 0, stdout: "" };

describe("ghProblem", () => {
	it("is undefined when gh is installed and logged in", () => {
		expect(ghProblem(gh(ok, ok))).toBeUndefined();
	});

	it("asks about github.com only, so another broken host does not read as logged out", () => {
		seen.length = 0;
		ghProblem(gh(ok, ok));
		expect(seen).toContainEqual(["auth", "status", "--hostname", "github.com"]);
	});

	it("names the install when gh did not start", () => {
		expect(ghProblem(gh({ status: null, stdout: "", error: new Error("ENOENT") }, ok))).toMatch(/not installed/);
	});

	it("names the install when gh exits non-zero", () => {
		expect(ghProblem(gh({ status: 1, stdout: "" }, ok))).toMatch(/not installed/);
	});

	it("names `gh auth login` when gh is logged out", () => {
		expect(ghProblem(gh(ok, { status: 1, stdout: "" }))).toMatch(/not logged in.*gh auth login/);
	});
});
