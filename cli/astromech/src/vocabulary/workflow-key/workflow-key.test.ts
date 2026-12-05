import { describe, expect, it } from "vitest";

import { workflowKey } from "./workflow-key.js";

describe("workflowKey", () => {
	it("a flat id is its own key", () => {
		expect(workflowKey("test:unit")).toBe("test:unit");
		expect(workflowKey("deploy-docs")).toBe("deploy-docs");
		expect(workflowKey("mark-stale")).toBe("mark-stale");
		expect(workflowKey("lint:markdown")).toBe("lint:markdown");
		expect(workflowKey("validate:specs")).toBe("validate:specs");
	});

	it("the script spelling of a hyphen compound has the key of the id", () => {
		expect(workflowKey("deploy:preview")).toBe("deploy-preview");
	});

	it("a task with no workflow of its own maps to the workflow that runs its check", () => {
		expect(workflowKey("format")).toBe("lint:code");
	});

	it("an old name is its own key: it names no workflow", () => {
		expect(workflowKey("verification.unitTests")).toBe("verification.unitTests");
		expect(workflowKey("stale")).toBe("stale");
	});

	it("an unknown name is its own key", () => {
		expect(workflowKey("preview")).toBe("preview");
		expect(workflowKey("nope")).toBe("nope");
	});
});
