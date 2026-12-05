import { describe, expect, it } from "vitest";

import { TASKS } from "../../../registry/index.js";
import { planTasks } from "./plan-tasks.js";

describe("planTasks", () => {
	it("classifies a task by how a turbo repo reaches it", () => {
		const kinds = Object.fromEntries(
			planTasks(
				{ tasks: ["build", "lint:markdown", "validate:specs", "validate:docs", "lint:commits"] },
				TASKS
			).map((t) => [t.id, t.kind])
		);
		expect(kinds).toEqual({
			build: "turbo",
			"lint:markdown": "tool",
			"validate:specs": "cli",
			"validate:docs": "cli",
			"lint:commits": "cli",
		});
	});

	it("carries the script name and the command of a tool leaf", () => {
		const [unit] = planTasks({ tasks: ["test:unit"] }, TASKS);
		expect(unit).toMatchObject({ id: "test:unit", script: "test:unit" });
		const [format] = planTasks({ tasks: ["format"] }, TASKS);
		expect(format).toMatchObject({ script: "format", kind: "tool", command: "prettier --write ." });
		const [preview] = planTasks({ tasks: ["deploy-preview"] }, TASKS);
		expect(preview).toBeUndefined();
	});

	it("plans nothing for an old name that stood for several tasks: it is no task any more", () => {
		expect(planTasks({ tasks: ["sourceQuality.formatting", "verification.unitTests"] }, TASKS)).toEqual([]);
	});

	it("lists a task once, however many entries name it", () => {
		expect(planTasks({ tasks: ["build", { name: "build", with: {} }] }, TASKS)).toHaveLength(1);
	});

	it("skips a task with no local equivalent, one switched off for local runs and an id the registry lacks", () => {
		const planned = planTasks(
			{ tasks: ["scan:code", "deploy", { name: "typecheck", local: false }, "label", "release"] },
			TASKS
		);
		expect(planned).toEqual([]);
	});

	it("uses the registry it is given", () => {
		const planned = planTasks(
			{ tasks: ["build"] },
			{ build: { group: "Delivery", scope: "package", local: { tool: "x" } } }
		);
		expect(planned).toMatchObject([{ id: "build", kind: "tool", command: "x" }]);
	});
});
