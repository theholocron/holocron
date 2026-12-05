import { describe, expect, it } from "vitest";

import { TASKS } from "../../registry/index.js";
import { KNOWN_TASKS, WORKFLOW_ONLY_TASKS } from "./known-tasks.js";

describe("KNOWN_TASKS", () => {
	it("holds every registry id and every workflow-only id", () => {
		for (const id of [...Object.keys(TASKS), ...WORKFLOW_ONLY_TASKS]) expect(KNOWN_TASKS.has(id)).toBe(true);
		expect(KNOWN_TASKS.size).toBe(Object.keys(TASKS).length + WORKFLOW_ONLY_TASKS.length);
	});

	it("keeps the workflow-only ids out of the registry", () => {
		for (const id of WORKFLOW_ONLY_TASKS) expect(TASKS[id]).toBeUndefined();
	});

	it("holds none of the old dotted names", () => {
		for (const old of ["verification.unitTests", "platform.repoValidation", "bookkeeping", "stale", "validate"]) {
			expect(KNOWN_TASKS.has(old)).toBe(false);
		}
	});
});
