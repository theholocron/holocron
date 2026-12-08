import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, describe, expect, it } from "vitest";

import { WORKFLOW_TEMPLATES } from "../github-action-thin-callers/index.js";
import { REUSABLE_WORKFLOWS } from "./github-action-reusable-workflows.js";

const wf = REUSABLE_WORKFLOWS["validate:hold"]!;

/** The shell script of the job's one step, the text after `run: |` with its indent taken off. */
const script = wf
	.split("        run: |\n")[1]!
	.split("\n")
	.map((line) => line.slice(10))
	.join("\n");

const dir = mkdtempSync(join(tmpdir(), "hold-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

/** Runs the step's script with a `gh` that answers with the given pull request, and returns its exit code and output. */
function run(pr: { draft: boolean; labels: string[] }, env: Record<string, string> = {}) {
	const body = JSON.stringify({ draft: pr.draft, labels: pr.labels.map((name) => ({ name })) });
	const gh = join(dir, "gh");
	writeFileSync(gh, `#!/usr/bin/env bash\necho '${body}'\n`);
	chmodSync(gh, 0o755);
	const result = spawnSync("bash", ["-c", script], {
		encoding: "utf8",
		env: { PATH: `${dir}:${process.env.PATH ?? ""}`, REPO: "o/r", NUMBER: "7", LABEL: "do not merge", ...env },
	});
	return { code: result.status, out: `${result.stdout}${result.stderr}` };
}

describe("validate:hold reusable workflow (#3120)", () => {
	it("fails a ready pull request that has the label, and says how to clear it", () => {
		const { code, out } = run({ draft: false, labels: ["chore", "do not merge"] });
		expect(code).toBe(1);
		expect(out).toContain(`#7 has the "do not merge" label`);
		expect(out).toContain("Remove the label");
	});

	it("passes a ready pull request without the label, and one with other labels", () => {
		expect(run({ draft: false, labels: [] }).code).toBe(0);
		expect(run({ draft: false, labels: ["chore", "dependencies"] }).code).toBe(0);
	});

	it("passes a draft even with the label: it cannot be merged yet", () => {
		const { code, out } = run({ draft: true, labels: ["do not merge"] });
		expect(code).toBe(0);
		expect(out).toContain("is a draft");
	});

	it("holds on the label it is given, and matches the name exactly", () => {
		expect(run({ draft: false, labels: ["hold"] }, { LABEL: "hold" }).code).toBe(1);
		expect(run({ draft: false, labels: ["do not merge now"] }).code).toBe(0);
	});

	it("passes when the event is not a pull request", () => {
		expect(run({ draft: false, labels: ["do not merge"] }, { NUMBER: "" }).code).toBe(0);
	});

	it("reads the labels from the API, not from the event payload, so a re-run sees the current ones", () => {
		expect(script).toContain('gh api "repos/$REPO/pulls/$NUMBER"');
		expect(wf).not.toContain("github.event.pull_request.labels");
		expect(wf).not.toContain("github.event.label");
	});

	it("takes the label as an input that defaults to do not merge, and needs only pull requests read", () => {
		expect(wf).toMatch(/inputs:\n\s+label:[\s\S]+?default: do not merge/);
		expect(wf).toContain("pull-requests: read");
		expect(wf).not.toContain("contents: write");
	});
});

describe("validate:hold thin caller", () => {
	const caller = WORKFLOW_TEMPLATES["validate:hold"]!;

	it("runs on the events that change the label, the draft state or the commits, with no paths filter", () => {
		for (const type of [
			"opened",
			"reopened",
			"synchronize",
			"ready_for_review",
			"converted_to_draft",
			"labeled",
			"unlabeled",
		]) {
			expect(caller).toContain(type);
		}
		expect(caller).not.toContain("paths:");
	});

	it("calls the reusable and never puts the label back", () => {
		expect(caller).toContain("uses: theholocron/holocron/.github/workflows/validate-hold.yml@ci-v1");
		expect(wf).not.toMatch(/gh (pr|issue) (edit|label)|--add-label/);
	});
});
