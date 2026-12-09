import { describe, expect, it } from "vitest";

import { taskCheckContexts } from "./task-check-contexts.js";

describe("taskCheckContexts", () => {
	it("returns [] with no config", () => {
		expect(taskCheckContexts({})).toEqual([]);
	});

	it("returns [] when tasks exist but none are required", () => {
		expect(
			taskCheckContexts({
				tasks: ["lint:code", "test:unit", { name: "typecheck" }],
			})
		).toEqual([]);
	});

	it("maps each required task to its check context", () => {
		expect(
			taskCheckContexts({
				tasks: [
					{ name: "lint:code", required: true },
					{ name: "test:unit", required: true },
					{ name: "typecheck", required: true },
				],
			})
		).toEqual([
			"typecheck / Run tsc --noEmit",
			"lint:code / Run eslint, actionlint and prettier",
			"test:unit / Conclusion",
		]);
	});

	it("orders task contexts by CI_ORDER regardless of manifest order", () => {
		expect(
			taskCheckContexts({
				tasks: [
					{ name: "test:unit", required: true },
					{ name: "typecheck", required: true },
					{ name: "lint:code", required: true },
					{ name: "measure:bundle", required: true },
				],
			})
		).toEqual([
			"typecheck / Run tsc --noEmit",
			"lint:code / Run eslint, actionlint and prettier",
			"test:unit / Conclusion",
			"measure:bundle / Upload bundle stats to Codecov",
		]);
	});

	it("appends extraRequiredChecks after the task contexts, in declared order", () => {
		expect(
			taskCheckContexts({
				tasks: [{ name: "lint:code", required: true }],
				extraRequiredChecks: ["codecov/patch", "codecov/project", "tsdown (every workspace)"],
			})
		).toEqual([
			"lint:code / Run eslint, actionlint and prettier",
			"codecov/patch",
			"codecov/project",
			"tsdown (every workspace)",
		]);
	});

	it("de-duplicates a context that appears as both a task context and an extra", () => {
		expect(
			taskCheckContexts({
				tasks: [{ name: "lint:code", required: true }],
				extraRequiredChecks: ["lint:code / Run eslint, actionlint and prettier", "codecov/patch"],
			})
		).toEqual(["lint:code / Run eslint, actionlint and prettier", "codecov/patch"]);
	});

	it("ignores a required task with no known check context", () => {
		expect(taskCheckContexts({ tasks: [{ name: "deploy", required: true }] })).toEqual([]);
	});

	it("gives a task spelled with a flat id the context of its own workflow", () => {
		expect(
			taskCheckContexts({
				tasks: [
					{ name: "typecheck", required: true },
					{ name: "lint:markdown", required: true },
				],
			})
		).toEqual(["typecheck / Run tsc --noEmit", "lint:markdown / Run markdownlint"]);
	});

	it("gives each half of the old formatting workflow its own context, and `format` the one of `lint:code`", () => {
		expect(
			taskCheckContexts({
				tasks: [
					{ name: "format", required: true },
					{ name: "lint:markdown", required: true },
					{ name: "lint:editorconfig", required: true },
					{ name: "lint:code", required: true },
				],
			})
		).toEqual([
			"lint:code / Run eslint, actionlint and prettier",
			"lint:editorconfig / Run editorconfig-checker",
			"lint:markdown / Run markdownlint",
		]);
	});

	describe("a task Sentinel runs (#3145)", () => {
		it("is required under the name Sentinel posts, not the Actions job's", () => {
			expect(
				taskCheckContexts({ tasks: [{ name: "lint:editorconfig", required: true, sentinel: true }] })
			).toEqual(["lint:editorconfig / Run editorconfig"]);
		});

		it("keeps the Actions job's name when Actions runs the task", () => {
			expect(
				taskCheckContexts({ tasks: [{ name: "lint:editorconfig", required: true, sentinel: false }] })
			).toEqual(["lint:editorconfig / Run editorconfig-checker"]);
		});

		it("leaves a Sentinel task that posts under the table's name as it is", () => {
			expect(
				taskCheckContexts({
					tasks: [
						{ name: "lint:markdown", required: true, sentinel: true },
						{ name: "lint:commits", required: true, sentinel: true },
					],
				})
			).toEqual(["lint:markdown / Run markdownlint", "lint:commits / Run commitlint"]);
		});

		it("does not add a context for a Sentinel task that is not required", () => {
			expect(taskCheckContexts({ tasks: [{ name: "lint:editorconfig", sentinel: true }] })).toEqual([]);
		});
	});

	it("accepts a bare string task (never required)", () => {
		expect(taskCheckContexts({ tasks: ["lint:code"], extraRequiredChecks: ["X"] })).toEqual(["X"]);
	});

	it("appends the required statuses a coverage provider reports once, after the extras", () => {
		expect(
			taskCheckContexts({ extraRequiredChecks: ["X", "cov/patch"] }, [
				{ name: "cov/project", required: true },
				{ name: "cov/patch", required: true },
				{ name: "cov/patch/a", required: false },
			])
		).toEqual(["X", "cov/patch", "cov/project"]);
	});
});
