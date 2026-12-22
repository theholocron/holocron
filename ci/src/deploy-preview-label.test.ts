import { describe, expect, it } from "vitest";

import { WORKFLOWS } from "./index.js";

/** The preview label gate (#3208): who deploys is decided in the workflow, so its text is what is pinned. */
describe("deploy-preview's label input", () => {
	const workflow = WORKFLOWS["deploy-preview"] ?? "";

	it("is off by default, so a repository that sets none keeps a preview per pull request", () => {
		expect(workflow).toMatch(/\n {6}label:\n[\s\S]*?default: ""\n {6}api-label:/);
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

/** The pull request's own API preview (#3420): the text of the workflow is what is pinned, as for the label gate. */
describe("deploy-preview's API preview inputs", () => {
	const workflow = WORKFLOWS["deploy-preview"] ?? "";

	it("are off by default, so a repository that sets none is unchanged", () => {
		expect(workflow).toMatch(/\n {6}api-label:\n[\s\S]*?default: ""\n {6}api-url-env:/);
		expect(workflow).toMatch(/\n {6}api-url-env:\n[\s\S]*?default: ""\n {6}api-app:/);
		expect(workflow).toMatch(/\n {6}api-app:\n[\s\S]*?default: api\n {6}project:/);
	});

	it("deploy again when the API label is added, but only for a pull request that has the preview label", () => {
		expect(workflow).toContain(
			"(inputs.api-label != '' && inputs.api-url-env != '' && github.event.label.name == inputs.api-label)"
		);
		// The API label sits inside the branch that already requires `label` on the pull request.
		expect(workflow).toMatch(
			/contains\(github\.event\.pull_request\.labels\.\*\.name, inputs\.label\) &&\n\s+\(github\.event\.action != 'labeled'/
		);
	});

	it("names the variable always and the API app only while the pull request carries the API label", () => {
		expect(workflow).toContain(
			"HOLOCRON_PREVIEW_API_ENV: ${{ inputs.api-label != '' && inputs.api-url-env || '' }}"
		);
		expect(workflow).toMatch(
			/HOLOCRON_PREVIEW_API_APP: \$\{\{ inputs\.api-label != '' && inputs\.api-url-env != '' && contains\(github\.event\.pull_request\.labels\.\*\.name, inputs\.api-label\) && inputs\.api-app \|\| '' \}\}/
		);
	});

	it("hands the CLI names only, never the branch on a command line", () => {
		const deploy = workflow.slice(workflow.indexOf("name: Deploy preview\n        id: deploy"));
		expect(deploy.slice(0, deploy.indexOf("uses: theholocron/holocron/ci/actions/holocron@ci-v1"))).toContain(
			"HOLOCRON_PREVIEW_BRANCH: ${{ github.event.pull_request.head.ref }}"
		);
		expect(workflow).not.toMatch(/args:[^\n]*head\.ref/);
	});

	it("has the cleanup on close remove the branch's variable, and only when one is wired", () => {
		expect(workflow).toContain(
			"${{ inputs.api-label != '' && inputs.api-url-env != '' && format('--api-env={0}', inputs.api-url-env) || '' }}"
		);
	});
});
