import { describe, expect, it } from "vitest";

import { WORKFLOWS } from "./index.js";

/** The preview label gate (#3208): who deploys is decided in the workflow, so its text is what is pinned. */
describe("deploy-preview's label input", () => {
	const workflow = WORKFLOWS["deploy-preview"] ?? "";

	it("is off by default, so a repository that sets none keeps a preview per pull request", () => {
		expect(workflow).toMatch(/\n {6}label:\n[\s\S]*?default: ""\n {6}project:/);
		expect(workflow).toContain("(inputs.label == '' && github.event.action != 'labeled')");
	});

	it("deploys only a labelled pull request, and on `labeled` only for that label", () => {
		expect(workflow).toContain("contains(github.event.pull_request.labels.*.name, inputs.label)");
		expect(workflow).toContain("github.event.action != 'labeled' || github.event.label.name == inputs.label");
	});

	it("does not consult the path filter once the label has asked", () => {
		expect(workflow).toContain('if [ -n "$LABEL" ]; then');
	});
});
