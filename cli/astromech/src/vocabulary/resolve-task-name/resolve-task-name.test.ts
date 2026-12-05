import { describe, expect, it } from "vitest";

import { isTask } from "../is-task/index.js";
import { resolveTaskName } from "./resolve-task-name.js";

describe("resolveTaskName", () => {
	it("a flat id stands for itself, and so does a workflow-only id", () => {
		expect(resolveTaskName("test:unit")).toBe("test:unit");
		expect(resolveTaskName("deploy-preview")).toBe("deploy-preview");
		expect(resolveTaskName("label")).toBe("label");
	});

	it("the script spelling of a hyphen compound is the id", () => {
		expect(resolveTaskName("deploy:preview")).toBe("deploy-preview");
		expect(resolveTaskName("sync:repo")).toBe("sync-repo");
	});

	it("a suite, an unknown name and an unknown script spelling stand for nothing", () => {
		expect(resolveTaskName("test")).toBeUndefined();
		expect(resolveTaskName("nope")).toBeUndefined();
		expect(resolveTaskName("nope:thing")).toBeUndefined();
	});

	it("an old dotted name stands for nothing: the aliases are gone", () => {
		const old = ["verification.unitTests", "sourceQuality.formatting", "delivery.publish", "bookkeeping", "stale"];
		for (const name of old) expect(resolveTaskName(name)).toBeUndefined();
	});
});

describe("isTask", () => {
	it("is true for the id", () => {
		expect(isTask("release", "release")).toBe(true);
		expect(isTask("deploy:preview", "deploy-preview")).toBe(true);
	});

	it("is false for another task, an old name and a name that is nothing", () => {
		expect(isTask("build", "release")).toBe(false);
		expect(isTask("delivery.publish", "release")).toBe(false);
		expect(isTask("nope", "release")).toBe(false);
	});
});
