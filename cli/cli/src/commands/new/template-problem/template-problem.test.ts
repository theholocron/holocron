import { describe, expect, it } from "vitest";

import type { GhResult } from "../new.type.js";
import { templateProblem } from "./template-problem.js";

const gh = (result: GhResult) => () => result;

describe("templateProblem", () => {
	it("is undefined for a template repository", () => {
		expect(templateProblem(gh({ status: 0, stdout: "true\n" }), "o/node-template")).toBeUndefined();
	});

	it("names the repository and the edit command when it is not a template", () => {
		const problem = templateProblem(gh({ status: 0, stdout: "false\n" }), "o/node-template");
		expect(problem).toContain("o/node-template is not flagged as a template");
		expect(problem).toContain("gh repo edit o/node-template --template");
	});

	it("says it could not read the repository when gh fails", () => {
		expect(templateProblem(gh({ status: 1, stdout: "" }), "o/node-template")).toMatch(
			/Could not read the template repository o\/node-template/
		);
	});

	it("asks for only the template flag", () => {
		const seen: string[][] = [];
		templateProblem((args) => {
			seen.push(args);
			return { status: 0, stdout: "true" };
		}, "o/x");
		expect(seen).toEqual([["repo", "view", "o/x", "--json", "isTemplate", "--jq", ".isTemplate"]]);
	});
});
