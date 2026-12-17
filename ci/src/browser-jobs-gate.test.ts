import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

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

	it("starts the apps with the command the caller names, and maps the Holocron key onto Cypress's own name", () => {
		const text = job(source, "user-flow");
		expect(text).toContain("start: ${{ inputs.user-flow-start }}");
		expect(text).toContain("project: ${{ inputs.cypress-project }}");
		expect(text).toContain("record: ${{ steps.record.outputs.record }}");
		expect(text).toContain("parallel: ${{ steps.record.outputs.record }}");
		// Cypress reads its own name: the Holocron secret is mapped onto it in this step's env only, and only when recording.
		expect(text).toContain(
			"CYPRESS_RECORD_KEY: ${{ steps.record.outputs.record == 'true' && (secrets.HOLOCRON_CYPRESS_RECORD_KEY || secrets.CYPRESS_RECORD_KEY) || '' }}"
		);
		expect(source).toMatch(/user-flow-start:[\s\S]*?default: "pnpm dev"/);
		// The second container has nothing to split when the run is not recorded, so it skips the specs.
		expect(text).toContain("if: ${{ matrix.containers == 1 || steps.record.outputs.record == 'true' }}");
	});

	describe("the decision to record to Cypress Cloud (#3214)", () => {
		const script = /id: record\n[\s\S]*?run: \|\n([\s\S]*?)\n\n/
			.exec(job(source, "user-flow"))![1]!
			.split("\n")
			.map((line) => line.replace(/^ {10}/, ""))
			.join("\n");

		/** Runs the step's script with the workflow's context as variables and returns what it wrote as `record`. */
		function decide(env: Record<string, string>): string {
			const dir = mkdtempSync(join(tmpdir(), "record-"));
			const output = join(dir, "out");
			writeFileSync(output, "");
			const result = spawnSync("bash", ["-e", "-c", script], {
				env: {
					PATH: process.env["PATH"] ?? "",
					HAS_KEY: "true",
					IS_TEMPLATE: "false",
					DRAFT: "",
					EVENT: "pull_request",
					REF_NAME: "123/merge",
					DEFAULT_BRANCH: "main",
					...env,
					GITHUB_OUTPUT: output,
				},
				encoding: "utf8",
			});
			expect(result.status).toBe(0);
			return /record=(\w+)/.exec(readFileSync(output, "utf8"))![1]!;
		}

		it("records a ready pull request, a merge group and a push to the default branch, when the key exists", () => {
			expect(decide({})).toBe("true");
			expect(decide({ DRAFT: "false" })).toBe("true");
			expect(decide({ EVENT: "merge_group" })).toBe("true");
			expect(decide({ EVENT: "push", REF_NAME: "main" })).toBe("true");
		});

		it("does not record without the key, in a template repository, for a draft, or for another push", () => {
			expect(decide({ HAS_KEY: "false" })).toBe("false");
			expect(decide({ IS_TEMPLATE: "true" })).toBe("false");
			expect(decide({ DRAFT: "true" })).toBe("false");
			expect(decide({ EVENT: "push", REF_NAME: "feature" })).toBe("false");
			expect(decide({ EVENT: "workflow_dispatch" })).toBe("false");
		});

		it("never compares the repository name, which `new repo` rewrites in a template", () => {
			expect(script).not.toContain("GITHUB_REPOSITORY");
			expect(job(source, "user-flow")).not.toContain("github.repository ");
		});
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

	it("builds with TurboSnap and skips Dependabot only when asked, both off by default", () => {
		expect(source).toMatch(/\n {6}only-changed:\n[\s\S]*?default: false/);
		expect(source).toMatch(/\n {6}skip-dependabot:\n[\s\S]*?default: false/);
		const text = job(source, "visual-and-composition");
		expect(text).toContain("onlyChanged: ${{ inputs.only-changed && 'true' || '' }}");
		expect(text).toContain("externals: ${{ matrix.project.externals || '' }}");
		expect(text).toContain("!(inputs.skip-dependabot && github.actor == 'dependabot[bot]')");
	});

	it("exits zero on unreviewed changes unless a project sets exitZeroOnChanges to false (#3341)", () => {
		const text = job(source, "visual-and-composition");
		const expression = /exitZeroOnChanges: \$\{\{ (.*) \}\}/.exec(text)?.[1] ?? "";
		// An absent key is null and `null == false` is true in an expression, so the key is compared as text.
		expect(expression).toBe("format('{0}', matrix.project.exitZeroOnChanges) == 'false' && 'false' || 'true'");
		expect(expression).not.toMatch(/exitZeroOnChanges\s*==\s*false/);
		// What GitHub gives format() for each value, and so the input chromaui/action reads.
		const input = (value: unknown): string =>
			(value === undefined || value === null ? "" : String(value)) === "false" ? "false" : "true";
		expect(input(undefined)).toBe("true");
		expect(input(true)).toBe("true");
		expect(input(false)).toBe("false");
		expect(source).toMatch(/`exitZeroOnChanges` defaults to true/);
	});

	it("fetches the whole history, which TurboSnap needs to find the baseline", () => {
		const text = job(source, "visual-and-composition");
		expect(text).toMatch(/actions\/checkout[\s\S]*?fetch-depth: 0/);
	});

	it("publishes nothing from a template repository or for a draft pull request, and names neither by repository", () => {
		const text = job(source, "visual-and-composition");
		expect(text).toContain("github.event.repository.is_template != true");
		expect(text).toContain("github.event.pull_request.draft != true");
		expect(text).not.toContain("github.repository ");
	});
});
