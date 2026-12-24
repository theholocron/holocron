import { describe, expect, it } from "vitest";

import { TASKS } from "../../registry/index.js";
import { circleciTasks } from "./circleci-tasks.js";

const ci = { circleci: {} };

describe("circleciTasks", () => {
	it("lists the gating tasks that have a runner, in CI order, with their check context", () => {
		const tasks = circleciTasks({ ci, tasks: ["test:unit", "typecheck", "lint:code"] });
		expect(tasks.map((t) => t.id)).toEqual(["typecheck", "lint:code", "test:unit"]);
		expect(tasks[0]).toEqual({
			id: "typecheck",
			job: "typecheck",
			context: "typecheck / Run tsc --noEmit",
			runs: ["typecheck"],
		});
		expect(tasks[2]!.job).toBe("test-unit");
		expect(tasks[2]!.context).toBe("test:unit / Conclusion");
	});

	it("folds a task with no workflow of its own into its host, with --check where it writes", () => {
		const tasks = circleciTasks({ ci, tasks: ["lint:code", "format"] });
		expect(tasks).toHaveLength(1);
		expect(tasks[0]!.runs).toEqual(["lint:code", "format --check"]);
	});

	it("leaves a task with no runner out, so a job never passes by doing nothing", () => {
		expect(circleciTasks({ ci, tasks: ["scan:code", "release", "validate:hold"] })).toEqual([]);
	});

	it("leaves out a task with ci: false or local: false", () => {
		const tasks = circleciTasks({
			ci,
			tasks: [{ name: "typecheck", ci: false }, { name: "build", local: false }, "lint:code"],
		});
		expect(tasks.map((t) => t.id)).toEqual(["lint:code"]);
	});

	it("leaves a task Sentinel posts to Sentinel, unless circleci.tasks names it, and then uses Sentinel's context", () => {
		const manifest = [{ name: "lint:editorconfig", sentinel: true }, "typecheck"];
		expect(circleciTasks({ ci, tasks: manifest }).map((t) => t.id)).toEqual(["typecheck"]);
		const named = circleciTasks({
			ci: { circleci: { tasks: ["lint:editorconfig"] } },
			tasks: manifest,
		});
		expect(named).toEqual([
			{
				id: "lint:editorconfig",
				job: "lint-editorconfig",
				context: "lint:editorconfig / Run editorconfig",
				runs: ["lint:editorconfig"],
			},
		]);
	});

	it("takes only the tasks circleci.tasks names, and resolves the script spelling of an id", () => {
		const tasks = circleciTasks({
			ci: { circleci: { tasks: ["typecheck"] } },
			tasks: ["typecheck", "build"],
		});
		expect(tasks.map((t) => t.id)).toEqual(["typecheck"]);
	});

	it("is empty with no manifest", () => {
		expect(circleciTasks({ ci })).toEqual([]);
	});

	it("ignores a name in circleci.tasks that is no task, rather than failing", () => {
		const tasks = circleciTasks({ ci: { circleci: { tasks: ["not-a-task"] } }, tasks: ["typecheck"] });
		expect(tasks).toEqual([]);
	});

	it("ignores a manifest entry that names no known task", () => {
		const tasks = circleciTasks({ ci, tasks: [{ name: "not-a-task" }, "typecheck"] });
		expect(tasks.map((t) => t.id)).toEqual(["typecheck"]);
	});

	it("runs a hosted task as it is when it has no check form of its own", () => {
		// Today `format` is the only hosted task and it has one, so the other branch is reached by hosting another.
		const markdown = TASKS["lint:markdown"]!;
		const before = markdown.host;
		markdown.host = "lint:code";
		try {
			const tasks = circleciTasks({ ci, tasks: ["lint:code", "lint:markdown", "format"] });
			// `lint:markdown` still has a job of its own (it has a context); here it is also part of `lint:code`'s
			expect(tasks.find((t) => t.id === "lint:code")?.runs).toEqual([
				"lint:code",
				"lint:markdown",
				"format --check",
			]);
		} finally {
			if (before === undefined) delete markdown.host;
			else markdown.host = before;
		}
	});
});
