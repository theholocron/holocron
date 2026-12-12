import { describe, expect, it } from "vitest";

import { WORKFLOWS } from "./index.js";

/** The text of one job, up to the next job or the end of the file. */
function job(source: string, name: string): string {
	const m = new RegExp(`\\n {2}${name}:\\n([\\s\\S]*?)(?=\\n {2}[\\w-]+:\\n|$)`).exec(source);
	if (!m) throw new Error(`no "${name}" job`);
	return m[1]!;
}

describe("test:unit's path-filtered browser jobs (#3214)", () => {
	const source = WORKFLOWS["test:unit"] ?? "";

	it("filters nothing by default, so a repository that sets no paths keeps every job on every change", () => {
		expect(source).toMatch(/\n {6}paths:\n[\s\S]*?default: "\[\]"\n/);
		expect(source).toContain(
			'if [ "$EVENT" != "pull_request" ] || [ "$(echo "$paths" | jq \'length\')" = "0" ]; then'
		);
	});

	it("gates the Storybook, interaction and user-flow jobs on the relevance job, and not the unit job", () => {
		for (const [name, flag] of [
			["storybook", "run-storybook"],
			["interaction-and-accessibility", "run-interaction"],
			["user-flow", "run-user-flow"],
		] as const) {
			const text = job(source, name);
			expect(text).toContain("needs: relevance");
			expect(text).toContain(`inputs.${flag} && needs.relevance.outputs.relevant == 'true'`);
		}
		expect(job(source, "unit")).not.toContain("needs: relevance");
	});

	it("reads the diff from a checkout, so the caller grants nothing beyond contents: read", () => {
		const text = job(source, "relevance");
		expect(text).toContain("contents: read");
		expect(text).not.toContain("pull-requests");
		expect(text).toContain("git diff --name-only --no-renames");
	});

	it("starts the apps with the command the caller names, and records to Cypress Cloud only with its key", () => {
		const text = job(source, "user-flow");
		expect(text).toContain("start: ${{ inputs.user-flow-start }}");
		expect(text).toContain("project: ${{ inputs.cypress-project }}");
		expect(text).toContain(
			"record: ${{ (secrets.HOLOCRON_CYPRESS_RECORD_KEY || secrets.CYPRESS_RECORD_KEY) != '' }}"
		);
		expect(text).toContain(
			"parallel: ${{ (secrets.HOLOCRON_CYPRESS_RECORD_KEY || secrets.CYPRESS_RECORD_KEY) != '' }}"
		);
		// Cypress reads its own name: the Holocron secret is mapped onto it in this step's env only.
		expect(text).toContain(
			"CYPRESS_RECORD_KEY: ${{ secrets.HOLOCRON_CYPRESS_RECORD_KEY || secrets.CYPRESS_RECORD_KEY }}"
		);
		expect(source).toMatch(/user-flow-start:[\s\S]*?default: "pnpm dev"/);
	});
});

describe("test:visual's path filter and missing tokens (#3214)", () => {
	const source = WORKFLOWS["test:visual"] ?? "";

	it("builds every change by default and skips a project without a token only when asked", () => {
		expect(source).toMatch(/\n {6}paths:\n[\s\S]*?default: "\[\]"\n/);
		expect(source).toMatch(/skip-without-token:[\s\S]*?default: false/);
	});

	it("gates the Chromatic job on the relevance job", () => {
		const text = job(source, "visual-and-composition");
		expect(text).toContain("needs: relevance");
		expect(text).toContain("needs.relevance.outputs.relevant == 'true'");
	});

	it("only says whether a token is set, never its value, and skips every later step when it is not", () => {
		const text = job(source, "visual-and-composition");
		expect(text).toMatch(/HAS_TOKEN: \$\{\{ \(.*\) != '' \}\}/);
		expect(text).toContain("secrets[matrix.project.secret]");
		expect(text).not.toMatch(/echo .*TOKEN"? >> "\$GITHUB_OUTPUT"/);
		expect(text.match(/if: \$\{\{ steps\.token\.outputs\.run == 'true' \}\}/g)).toHaveLength(3);
	});
});
