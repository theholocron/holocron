import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { workflowFile } from "@theholocron/ci";
import { describe, expect, it } from "vitest";

import { WORKFLOW_TEMPLATES } from "../github-action-thin-callers/index.js";
import {
	hostedReusableWorkflows,
	REUSABLE_ACTIONS,
	REUSABLE_WORKFLOWS,
	reusableTemplates,
	WORKFLOW_TEMPLATE_PROPERTIES,
} from "./github-action-reusable-workflows.js";

describe("REUSABLE_WORKFLOWS['release'] — npm provenance", () => {
	it("installs sigstore next to npm 11, which the provenance step needs at module parse time", () => {
		expect(REUSABLE_WORKFLOWS["release"]).toContain("npm install -g npm@11 sigstore");
	});
});

describe("hostedReusableWorkflows()", () => {
	const hosted = hostedReusableWorkflows();

	it("keeps only the reusables that run when another workflow calls them", () => {
		expect(hosted.size).toBeGreaterThan(25);
		const other = [...hosted]
			.filter(([, text]) => !/^on: # yamllint disable-line rule:truthy\n {2}workflow_call:/m.test(text))
			.map(([name]) => name);
		expect(other).toEqual([]);
	});

	it("leaves out the ones that are also started by an event or by hand, which run where they live", () => {
		const left = ["tag", "sync-dispatch"];
		expect(left.filter((name) => !(name in REUSABLE_WORKFLOWS))).toEqual([]);
		expect(left.filter((name) => hosted.has(name))).toEqual([]);
	});

	it("takes its text from the same map `holocron sync github` pushes", () => {
		expect([...hosted].filter(([name, text]) => text !== REUSABLE_WORKFLOWS[name])).toEqual([]);
	});

	it("no reusable workflow calls an action by a path into the caller's checkout", () => {
		const local = Object.entries(REUSABLE_WORKFLOWS).filter(([, text]) => /uses: \.\/ci\/actions\//.test(text));
		expect(local.map(([id]) => id)).toEqual([]);
	});

	it("calls every action in the hosted copies by its `ci-v1` reference", () => {
		const local = [...hosted].filter(([, text]) => /uses: \.\/ci\/actions\//.test(text));
		expect(local.map(([name]) => name)).toEqual([]);
		const code = hosted.get("lint:code")!;
		expect(code).toContain("uses: theholocron/holocron/ci/actions/format@ci-v1");
		expect(code).toContain("uses: theholocron/holocron/ci/actions/setup@ci-v1");
	});

	it("leaves the copy other repos call on the ci-v1 references", () => {
		const code = REUSABLE_WORKFLOWS["lint:code"]!;
		expect(code).toContain("uses: theholocron/holocron/ci/actions/format@ci-v1");
		expect(code).toContain("uses: theholocron/holocron/ci/actions/setup@ci-v1");
		expect(code).not.toContain("uses: ./ci/actions/format");
	});
});

describe("reusableTemplates()", () => {
	const batch = reusableTemplates();

	it("emits only what theholocron/.github still holds: the workflows that run where they live, the starters and their properties", () => {
		const hosted = hostedReusableWorkflows();
		const kept = Object.keys(REUSABLE_WORKFLOWS).filter((id) => !hosted.has(id));
		expect(kept.sort()).toEqual(["sync-dispatch", "tag"]);
		expect(batch.size).toBe(
			kept.length + Object.keys(WORKFLOW_TEMPLATES).length - 1 + Object.keys(WORKFLOW_TEMPLATE_PROPERTIES).length
		);
		for (const id of kept) {
			expect(batch.has(`.github/workflows/${workflowFile(id)}`)).toBe(true);
		}
		for (const id of Object.keys(WORKFLOW_TEMPLATES).filter((name) => name !== "deploy-testflight")) {
			expect(batch.has(`workflow-templates/${workflowFile(id)}`)).toBe(true);
		}
	});

	it("no longer pushes a hosted reusable or a composite action: those live in holocron at ci-v1", () => {
		const paths = [...batch.keys()];
		expect(paths.filter((path) => path.startsWith(".github/actions/"))).toEqual([]);
		expect(paths.filter((path) => path.startsWith(".github/workflows/")).sort()).toEqual([
			".github/workflows/sync-dispatch.yml",
			".github/workflows/tag.yml",
		]);
	});

	it("writes starters for general-purpose callers but not protected TestFlight delivery", () => {
		expect(batch.has("workflow-templates/deploy-testflight.yml")).toBe(false);
		for (const name of ["lint-editorconfig", "lint-markdown", "validate-specs", "validate-docs", "test-unit"]) {
			expect([name, batch.has(`workflow-templates/${name}.yml`)]).toEqual([name, true]);
		}
	});

	it("writes starters that are thin callers into holocron at ci-v1 under the task id, with no old name left", () => {
		const unit = batch.get("workflow-templates/test-unit.yml")!;
		expect(unit).toMatch(/^name: test:unit$/m);
		expect(unit).toContain("uses: theholocron/holocron/.github/workflows/test-unit.yml@ci-v1");
		const starters = [...batch].filter(([path]) => path.startsWith("workflow-templates/") && path.endsWith(".yml"));
		expect(starters.length).toBe(Object.keys(WORKFLOW_TEMPLATES).length - 1);
		expect(starters.filter(([, text]) => text.includes("theholocron/.github/.github/"))).toEqual([]);
		expect(
			starters.filter(([, text]) => /@main\b/.test(text.replace(/actions\/[\w-]+@[0-9a-f]{40}/g, "")))
		).toEqual([]);
		// no starter is filed under an old dotted name
		expect(starters.filter(([path]) => /verification|sourceQuality|platform\./.test(path))).toEqual([]);
	});

	it("files the starter workflows under the task id, not an old name", () => {
		expect(batch.has("workflow-templates/test-unit.yml")).toBe(true);
		expect(batch.has("workflow-templates/verification.unitTests.yml")).toBe(false);
	});

	it("ships the holocron composite action that CI jobs use to run a task", () => {
		expect(REUSABLE_ACTIONS).toHaveProperty("holocron/action");
		const action = REUSABLE_ACTIONS["holocron/action"]!;
		expect(action).toBeDefined();
		expect(action).toContain("name: Holocron");
		expect(action).toContain("using: composite");
		// inputs reach `run:` only through env — no `${{ }}` inside a shell script
		expect(action).toContain("HOLOCRON_TASK: ${{ inputs.task }}");
		expect(action).not.toMatch(/run:[^\n]*\$\{\{\s*inputs\./);
		// invokes the built entry directly — a .bin shim pnpm doesn't create for
		// an unbuilt workspace package
		expect(action).toContain('require.resolve("@theholocron/cli")');
		expect(action).toContain('node "$cli" "$@"');
		expect(action).not.toMatch(/^\s+run: pnpm exec holocron/m);
		// generalised beyond `run` — any subcommand via `command:` (holocron#655)
		expect(action).toContain("HOLOCRON_COMMAND: ${{ inputs.command }}");
		expect(action).toMatch(/if \[ "\$HOLOCRON_COMMAND" = "run" \]/);
	});

	it("captures the holocron invocation's full output to a file, exposed as log-file (holocron#769/#794)", () => {
		const action = REUSABLE_ACTIONS["holocron/action"]!;
		expect(action).toContain("outputs:");
		expect(action).toContain("log-file:");
		expect(action).toContain("value: ${{ steps.run.outputs.log-file }}");
		// tee, not just redirect — the live Actions log still streams normally
		expect(action).toContain('node "$cli" "$@" 2>&1 | tee "$log_file"');
		// PIPESTATUS[0], not $? -- $? after a pipe is tee's exit code (always 0),
		// which would silently mask a real task failure.
		expect(action).toContain("exit_code=${PIPESTATUS[0]}");
		expect(action).toContain('exit "$exit_code"');
	});

	it("platform.repoSync.yml runs `holocron sync` through the holocron action — not a hard-coded packages/cli path (holocron#655)", () => {
		const wf = REUSABLE_WORKFLOWS["sync-repo"]!;
		expect(wf).toContain("uses: theholocron/holocron/ci/actions/holocron@ci-v1");
		expect(wf).toMatch(/command: sync/);
		expect(wf).not.toContain("node cli/cli/dist/cli.mjs");
		// the standalone `pnpm build` step is gone — the action handles it
		expect(wf).not.toMatch(/^\s+- run: pnpm build\n\s+name: Build CLI/m);
	});

	it("applies the do-not-edit header to YAML — no timestamp", () => {
		const typecheck = batch.get(".github/workflows/tag.yml")!;
		expect(typecheck.startsWith("# AUTO-GENERATED — do not edit in theholocron/.github directly.\n")).toBe(true);
		expect(typecheck).toContain(
			"# Source:  theholocron/holocron · cli/astromech/src/generators/github-action-reusable-workflows/github-action-reusable-workflows.ts"
		);
		expect(typecheck).toContain("# Tool:    holocron sync github");
		// A live `Synced:` timestamp would defeat sync-github's unchanged-file skip.
		expect(typecheck).not.toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/);
		expect(typecheck).not.toContain("Synced:");
		// header, then the real workflow
		expect(typecheck).toContain("\nname: Tag\n");
	});

	it("leaves the starter-workflow .properties.json bare (native JSON, no header)", () => {
		const props = batch.get("workflow-templates/label.properties.json")!;
		expect(props.startsWith("#")).toBe(false);
		expect(JSON.parse(props)).toMatchObject({ name: "Bookkeeping", iconName: "octicon tag" });
	});

	it("adds a .properties.json only for templates that have properties", () => {
		const propsKeys = [...batch.keys()].filter((k) => k.endsWith(".properties.json"));
		expect(propsKeys).toEqual(["workflow-templates/label.properties.json"]);
		expect(batch.has("workflow-templates/label.yml")).toBe(true);
	});
});

describe("REUSABLE_WORKFLOWS — the CI suite runs `holocron run`", () => {
	it("verification.typeSafety.yml runs the task through the holocron action", () => {
		const wf = REUSABLE_WORKFLOWS["typecheck"]!;
		expect(wf).toContain("uses: theholocron/holocron/ci/actions/holocron@ci-v1");
		expect(wf).toMatch(/task: typecheck/);
		expect(wf).not.toContain("run: pnpm typecheck");
	});

	it("test-unit.yml unit job runs the task through the holocron action", () => {
		const wf = REUSABLE_WORKFLOWS["test:unit"]!;
		expect(wf).toContain("uses: theholocron/holocron/ci/actions/holocron@ci-v1");
		expect(wf).toMatch(/task: test:unit/);
		expect(wf).not.toContain("run: pnpm test:coverage");
	});

	it("test-unit.yml's storybook job uploads one Codecov flag per group when uploads is set", () => {
		const reusable = REUSABLE_WORKFLOWS["test:unit"]!;
		const storybook = reusable.split("\n  storybook:\n")[1]!.split("\n  interaction-and-accessibility:\n")[0]!;

		expect(storybook).toContain("if: ${{ inputs.uploads == '' }}");
		expect(storybook).toContain('upload coverage --uploads "$UPLOADS"');
		// Without the merge commit's parents, the upload is filed under the merge commit and no status sees it.
		expect(storybook).toContain("fetch-depth: ${{ inputs.uploads != '' && '2' || '1' }}");
	});

	it("test-unit.yml carries no Chromatic job or inputs (holocron#394/#1062)", () => {
		// GitHub evaluates a job's `if:` before expanding its `strategy.matrix`,
		// so no `chromatic-projects` default (empty or otherwise) can make a
		// *disabled* Chromatic job disappear from PR checks -- only not
		// generating the job at all does. Chromatic moved to its own task/
		// reusable workflow (test:visual) that a repo only
		// gets when it lists the task; test:unit itself must
		// never regain a run-chromatic/chromatic-projects input or a
		// visual-and-composition job.
		const wf = REUSABLE_WORKFLOWS["test:unit"]!;
		expect(wf).not.toContain("run-chromatic");
		expect(wf).not.toContain("chromatic-projects");
		expect(wf).not.toContain("visual-and-composition");
		expect(wf).not.toContain("chromaui/action");
	});

	it("verification.visualRegression.yml runs one matrix job per chromatic-projects entry, with no if: gate (holocron#394/#1062)", () => {
		const wf = REUSABLE_WORKFLOWS["test:visual"]!;
		expect(wf).toContain("chromaui/action");
		expect(wf).toMatch(/chromatic-projects:[\s\S]*?required: true/);
		expect(wf).not.toMatch(/visual-and-composition:\s*\n\s*if:/);
	});

	it("every Codecov upload fails its step when it fails, instead of passing silently (holocron#934)", () => {
		for (const name of ["test:unit", "release"] as const) {
			const uploads = REUSABLE_WORKFLOWS[name]!.split("- uses: codecov/codecov-action@").slice(1);
			expect(uploads.length).toBeGreaterThan(0);
			for (const step of uploads) {
				const head = step.split("\n\n")[0]!;
				// Test results are analytics no required status reads, so only they may fail without the job.
				expect(head).toContain(
					head.includes("report_type: test_results") ? "fail_ci_if_error: false" : "fail_ci_if_error: true"
				);
			}
		}
		// coverage + test results in the unit and Storybook jobs, the empty upload, plus the release-commit upload.
		// The per-flag upload is the codecov-upload action, not a codecov-action step, so it isn't counted here.
		expect(REUSABLE_WORKFLOWS["test:unit"]!.split("- uses: codecov/codecov-action@")).toHaveLength(6);
		expect(REUSABLE_WORKFLOWS["release"]!.split("- uses: codecov/codecov-action@")).toHaveLength(2);
	});

	it.each(["test:unit", "typecheck", "build"] as const)(
		"%s takes an `affected` input that is off by default and fetches full history only when it is on",
		(name) => {
			const wf = REUSABLE_WORKFLOWS[name]!;
			expect(wf).toMatch(
				/affected:\s*\n\s*description:[^\n]*\n\s*type: boolean\n\s*required: false\n\s*default: false/
			);
			// a quoted '0': the number 0 is falsy in an expression, so `x && 0 || 1` is always 1
			expect(wf).toContain("fetch-depth: ${{ inputs.affected && '0' || '1' }}");
			expect(wf).toContain("affected: ${{ inputs.affected }}");
		}
	);

	it("test:unit posts the Codecov statuses with an empty upload when an affected run wrote no report, and only then", () => {
		const wf = REUSABLE_WORKFLOWS["test:unit"]!;
		const unit = wf.split("\n  storybook:\n")[0]!;
		expect(unit).toContain("run_command: empty-upload");
		expect(unit).toContain(
			"if: ${{ inputs.affected && (inputs.uploads == '' && steps.reports.outputs.coverage != 'true' || inputs.uploads != '' && steps.flags.outputs.uploaded == '0') }}"
		);
		// without `affected` an upload still runs unconditionally, so a missing report stays an error
		expect(unit).toContain(
			"if: ${{ inputs.uploads == '' && (!inputs.affected || steps.reports.outputs.coverage == 'true') }}"
		);
		expect(unit).toContain("(!inputs.affected || steps.reports.outputs.tests == 'true')");
	});

	it("setup keys the Turbo cache by workflow and job so every job saves its own entries", () => {
		const action = REUSABLE_ACTIONS["setup/action"]!;
		expect(action).toContain(
			"key: turbo-${{ runner.os }}-${{ github.workflow }}-${{ github.job }}-${{ github.sha }}"
		);
		// the same job's earlier commit comes first, any turbo cache last
		expect(action).toMatch(
			/restore-keys: \|\n\s+turbo-\$\{\{ runner\.os \}\}-\$\{\{ github\.workflow \}\}-\$\{\{ github\.job \}\}-\n\s+turbo-\$\{\{ runner\.os \}\}-\n/
		);
	});

	it("codecov-upload verifies the CLI, authenticates with the job's OIDC token and uploads one flag per entry", () => {
		const action = REUSABLE_ACTIONS["codecov-upload/action"]!;
		expect(action).toContain("gpg --verify codecov.SHA256SUM.sig codecov.SHA256SUM");
		expect(action).toContain("sha256sum -c codecov.SHA256SUM");
		expect(action).toContain("audience=https://codecov.io");
		expect(action).toContain('echo "::add-mask::$token"');
		expect(action).toContain('--flag "$flag"');
		expect(action).toContain("--fail-on-error");
		// the commit and report exist before the first flag uploads, as codecov-action does it
		expect(action.indexOf("create-commit")).toBeGreaterThan(-1);
		expect(action.indexOf("create-report")).toBeLessThan(action.indexOf("do-upload"));
		// nothing uploaded is an error unless the caller says an empty run is expected
		expect(action).toMatch(/uploaded" -eq 0 \] && \[ "\$ALLOW_EMPTY" != "true"/);
	});

	it("codecov-upload asks for a new OIDC token before every upload, because one token does not last a whole run", () => {
		const action = REUSABLE_ACTIONS["codecov-upload/action"]!;
		// the request lives in one function, not inline once at the top
		expect(action.match(/ACTIONS_ID_TOKEN_REQUEST_URL&audience=https:\/\/codecov\.io/g)).toHaveLength(1);
		expect(action).toMatch(/fetch_token\(\) \{/);
		// the first token is for create-commit and create-report; each upload attempt then takes its own
		expect(action.indexOf("fetch_token || exit 1")).toBeLessThan(action.indexOf("create-commit"));
		expect(action.indexOf("until fetch_token")).toBeGreaterThan(action.indexOf("create-report"));
		// a failed request fails the step instead of uploading with a stale or empty token
		expect(action).toMatch(/Could not get an OIDC token\."\n\s+return 1/);
	});

	it("codecov-upload uploads each report with its paths from the repo root, and leaves out an empty one", () => {
		const action = REUSABLE_ACTIONS["codecov-upload/action"]!;
		// a package-relative `SF:src/index.ts` is ambiguous across the packages, so Codecov rejects the report
		expect(action).toContain("rooted_copy()");
		expect(action).toContain('awk -v prefix="$dir/"');
		expect(action).toContain('--file "$reports/$flag.$n.info"');
		// the upload takes the copy, never the original report
		expect(action).not.toMatch(/args\+=\(--file "\$f"\)/);
		// a report at the repo root, and a path that is already absolute, keep their paths
		expect(action).toContain('case "$dir" in . | coverage) dir="" ;; esac');
		expect(action).toContain('substr($0, 4, 1) != "/"');
		// a report with no source file is left out instead of uploaded to be rejected as empty
		expect(action).toContain("if ! grep -q '^SF:' \"$f\"; then");
		expect(action).toMatch(/if \[ "\$n" -eq 0 \]; then\n\s+echo "· \$flag: no coverage files"\n\s+continue/);
	});

	it("codecov-upload tries each flag's upload up to four times before it fails the job", () => {
		const action = REUSABLE_ACTIONS["codecov-upload/action"]!;
		expect(action).toMatch(/until fetch_token && "\$CODECOV_CLI" do-upload [^\n]*--fail-on-error/);
		expect(action).toContain('if [ "$attempt" -ge 4 ]');
		// the failure that ends the retries still fails the step
		expect(action).toMatch(/Codecov rejected the \$flag upload[^\n]*\n\s+exit 1/);
		// a wait grows with each attempt, so a short outage is outlasted
		expect(action).toContain("wait=$((attempt * 15))");
	});

	it("test:unit uploads per flag only when `uploads` is set, and the old single upload otherwise", () => {
		const unit = REUSABLE_WORKFLOWS["test:unit"]!.split("\n  storybook:\n")[0]!;
		expect(unit).toMatch(/uploads:\s*\n\s*description:[^\n]*\n\s*type: string\n\s*required: false\n\s*default: ""/);
		expect(unit).toContain("if: ${{ inputs.uploads != '' }}");
		// the coverage provider's command, with the JSON list in the environment so it stays one argument
		expect(unit).not.toContain("actions/codecov-upload");
		expect(unit).toContain("UPLOADS: ${{ inputs.uploads }}");
		expect(unit).toContain("ALLOW_EMPTY: ${{ inputs.affected }}");
		expect(unit).toContain('set -- upload coverage --uploads "$UPLOADS"');
		expect(unit).toContain(
			"if: ${{ inputs.uploads == '' && (!inputs.affected || steps.reports.outputs.coverage == 'true') }}"
		);
		// the empty upload follows whichever upload path ran
		expect(unit).toContain("inputs.uploads != '' && steps.flags.outputs.uploaded == '0'");
	});

	it("a failed Codecov upload fails the unit-test job, leaving 'required' to decide what blocks a merge (holocron#934)", () => {
		expect(REUSABLE_WORKFLOWS["test:unit"]!).not.toContain("continue-on-error");
	});

	it("but a failed release-commit upload doesn't fail an already-published release or skip the Sentry steps (holocron#934)", () => {
		const step = REUSABLE_WORKFLOWS["release"]!.split("- uses: codecov/codecov-action@")[1]!.split("\n\n")[0]!;
		expect(step).toContain("continue-on-error: true");
	});

	it("the CodeQL scan takes an optional config file and hands it to init, empty by default (holocron#3147)", () => {
		const wf = REUSABLE_WORKFLOWS["scan:code"] ?? REUSABLE_WORKFLOWS["scan-code"] ?? "";
		expect(wf).toMatch(/config-file:[\s\S]*?type: string[\s\S]*?required: false[\s\S]*?default: ""/);
		const init = wf.split("github/codeql-action/init@")[1]!.split("\n\n")[0]!;
		expect(init).toContain("languages: ${{ matrix.language }}");
		expect(init).toContain("config-file: ${{ inputs.config-file }}");
	});

	it("the CodeQL scan takes a query suite, a language list and an autobuild switch, defaults unchanged (holocron#3314)", () => {
		const wf = REUSABLE_WORKFLOWS["scan:code"] ?? REUSABLE_WORKFLOWS["scan-code"] ?? "";
		expect(wf).toMatch(/queries:[\s\S]*?type: string[\s\S]*?required: false[\s\S]*?default: ""/);
		expect(wf).toMatch(/languages:[\s\S]*?type: string[\s\S]*?required: false[\s\S]*?default: ""/);
		expect(wf).toMatch(/autobuild:[\s\S]*?type: boolean[\s\S]*?required: false[\s\S]*?default: true/);
		expect(wf).toContain("default: javascript-typescript");
		const init = wf.split("github/codeql-action/init@")[1]!.split("\n\n")[0]!;
		expect(init).toContain("queries: ${{ inputs.queries }}");
		// One job per language, named by the matrix, so a single language keeps `Analyze (javascript-typescript)`.
		expect(wf).toContain("name: Analyze (${{ matrix.language }})");
		expect(wf).toContain(`format('["{0}"]', inputs.language)`);
		const autobuild = wf.split("github/codeql-action/autobuild@")[1]!.split("\n\n")[0]!;
		expect(autobuild).toContain("if: inputs.autobuild");
		expect(wf).toContain("category: /language:${{ matrix.language }}");
	});

	it("the Sentry release step uploads the sourcemaps its caller names and never fails a published release (holocron#3138)", () => {
		const wf = REUSABLE_WORKFLOWS["release"]!;
		expect(wf).toMatch(/sentry-sourcemaps:[\s\S]*?default: "\*\*\/dist"/);
		const step = wf.split("- name: Create Sentry release")[1]!.split("\n\n")[0]!;
		expect(step).toContain("continue-on-error: true");
		expect(step).toContain("sourcemaps: ${{ inputs.sentry-sourcemaps }}");
		expect(step).not.toContain('sourcemaps: "**/dist"');
	});

	it("delivery.publish.yml uploads coverage for the [skip ci] release commit (holocron#644)", () => {
		const wf = REUSABLE_WORKFLOWS["release"]!;
		// detect the release commit semantic-release just pushed
		expect(wf).toMatch(/BEFORE=\$\(git rev-parse HEAD\)/);
		expect(wf).toMatch(/echo "commit=\$AFTER" >> "\$GITHUB_OUTPUT"/);
		// run tests + upload, keyed to that SHA so the next PR compares cleanly
		expect(wf).toMatch(/if: \$\{\{ steps\.release\.outputs\.commit != '' \}\}/);
		expect(wf).toContain("override_commit: ${{ steps.release.outputs.commit }}");
		expect(wf).toContain("codecov/codecov-action@");
	});

	it("delivery.publish.yml deploys from its own job, so VERCEL_TOKEN never reaches the release job (holocron#930)", () => {
		const wf = REUSABLE_WORKFLOWS["release"]!;
		const [releaseJob, rest] = wf.split("\n  deploy:\n") as [string, string];
		const deployJob = rest.split("\n  sync-readme:")[0]!;

		// A separate job after the release, only when opted in and something published.
		expect(deployJob).toContain("needs: release");
		expect(deployJob).toContain("inputs.deploy-on-release == true");
		expect(deployJob).toContain("needs.release.outputs.commit != ''");
		expect(deployJob).toContain("inputs.dry-run != true");
		// It deploys the release commit, from the release job's outputs.
		expect(deployJob).toContain("ref: ${{ needs.release.outputs.commit }}");
		expect(deployJob).toContain("command: deploy on-release");
		// It records each deploy as a tag (holocron#2330) in a separate step: the write token is in that step's
		// environment only, and the checkout (the deploy script's) keeps no credential.
		expect(deployJob).toContain("persist-credentials: false");
		expect(deployJob).not.toContain("persist-credentials: true");
		const [deployStep, recordStep] = deployJob.split("name: Record the deploys") as [string, string];
		expect(deployStep).toContain("--record-file=");
		expect(deployStep).not.toContain("GITHUB_TOKEN");
		expect(recordStep).toContain("GITHUB_TOKEN: ${{ github.token }}");
		expect(recordStep).toContain("--record");
		expect(recordStep).toContain("if: ${{ !cancelled() }}");
		for (const output of ["channel", "previous", "commit"]) {
			expect(deployJob).toContain(`needs.release.outputs.${output}`);
			expect(releaseJob).toContain(`${output}: \${{ steps.release.outputs.${output} }}`);
		}
		// Only the deploy job gets the token.
		expect(deployJob).toContain("VERCEL_TOKEN: ${{ secrets.HOLOCRON_VERCEL_TOKEN || secrets.VERCEL_TOKEN }}");
		expect(releaseJob.split("\n  deploy:")[0]).not.toContain("VERCEL_TOKEN: ${{");
	});

	it("delivery.previewCheck runs `holocron resolve checks` then `check resolved` with the preview URL input", () => {
		const previewCheck = REUSABLE_WORKFLOWS["check-preview"]!;
		expect(previewCheck).toContain("workflow_call:");
		expect(previewCheck).toMatch(/preview-url:\s*\n\s*description:/);
		expect(previewCheck).toContain("command: resolve checks");
		expect(previewCheck).toContain("command: check resolved");
		expect(previewCheck).toContain(
			"args: --checks-file=${{ runner.temp }}/monitoring-checks.json --vercel-project=${{ inputs.vercel-project }} ${{ steps.validate.outputs.url }}"
		);
	});

	it("delivery.previewCheck validates the preview URL before forwarding it anywhere", () => {
		const previewCheck = REUSABLE_WORKFLOWS["check-preview"]!;
		// Review on #1024: the triggering deployment_status event's
		// environment_url is attacker-influenceable (anyone with
		// `deployments: write` can set it), so it must be validated as an
		// https://*.vercel.app URL -- closing both an SSRF vector (fetching
		// an internal host) and argument injection (a string that fails to
		// parse can't carry embedded whitespace or shell metacharacters) --
		// before the monitoring-resolve-checks/run-resolved steps (which
		// forward steps.validate.outputs.url, never the raw input) ever run.
		expect(previewCheck).toMatch(/id: validate[\s\S]*hostname[\s\S]*\.vercel\.app/);
		expect(previewCheck.indexOf("id: validate")).toBeLessThan(previewCheck.indexOf("command: resolve checks"));
		expect(previewCheck).not.toContain("args: --cwd=${{ inputs.cwd }} ${{ inputs.preview-url }}");
	});

	it("delivery.previewCheck declares VERCEL_TOKEN and VERCEL_PROTECTION_BYPASS_SECRET as optional", () => {
		const previewCheck = REUSABLE_WORKFLOWS["check-preview"]!;
		// Review on #1030: Vercel's Deployment Protection (on by default for
		// Preview deployments) redirects an unauthenticated request to its
		// own SSO login before this job's own fetch ever reaches the app --
		// confirmed live. Both secrets are optional (required: false) since
		// a check against a non-Vercel URL, or one with protection
		// disabled, needs neither.
		expect(previewCheck).toMatch(/VERCEL_TOKEN:\s*\n\s*description:[\s\S]*?required: false/);
		expect(previewCheck).toMatch(/VERCEL_PROTECTION_BYPASS_SECRET:\s*\n\s*description:[\s\S]*?required: false/);
	});

	it("delivery.previewCheck splits config-loading from the credentialed request into separate steps (review on #1032)", () => {
		const previewCheck = REUSABLE_WORKFLOWS["check-preview"]!;
		// `resolve-checks` loads and runs a PR's own holocron.config.ts --
		// untrusted. It must come first and must never see either secret,
		// or a malicious config could read and exfiltrate them before the
		// credentialed step ever runs.
		expect(previewCheck).toContain("command: resolve checks");
		expect(previewCheck).toContain("command: check resolved");
		const resolveIndex = previewCheck.indexOf("command: resolve checks");
		const runResolvedIndex = previewCheck.indexOf("command: check resolved");
		expect(resolveIndex).toBeGreaterThan(-1);
		expect(resolveIndex).toBeLessThan(runResolvedIndex);

		// The two commands live in separate steps -- each one's own `- name:`
		// block, sliced out independently, rather than trusting that
		// `resolveIndex`'s containing step happens not to mention the
		// secrets anywhere textually after it.
		const steps = previewCheck.split(/\n(?= {6}- )/);
		const resolveStep = steps.find((s) => s.includes("command: resolve checks"));
		const runResolvedStep = steps.find((s) => s.includes("command: check resolved"));
		expect(resolveStep).toBeDefined();
		expect(runResolvedStep).toBeDefined();

		// No `env:` key at all on the resolve step -- not just "doesn't
		// mention these two secrets by name" (which the step's own
		// explanatory comment legitimately does, to say why they're absent).
		expect(resolveStep).not.toMatch(/^\s+env:/m);
		// Gated on author trust (holocron#1057) -- see the dedicated test
		// for this below -- but still only ever read in this step, never
		// the resolve-checks one.
		expect(runResolvedStep).toContain("secrets.VERCEL_TOKEN");
		expect(runResolvedStep).toContain("secrets.VERCEL_PROTECTION_BYPASS_SECRET");
	});

	it("delivery.previewCheck never sets either secret job-wide — only within the run-resolved step's own env", () => {
		const previewCheck = REUSABLE_WORKFLOWS["check-preview"]!;
		// A job-level `env:` block (immediately under runs-on/timeout-minutes,
		// before `steps:`) would hand both secrets to every step, including
		// the untrusted resolve-checks one -- the exact leak this split
		// exists to close (review on #1032). Sliced out and asserted
		// directly, rather than trusting step-level assertions elsewhere to
		// rule it out.
		const stepsIndex = previewCheck.indexOf("    steps:");
		const jobHeader = previewCheck.slice(previewCheck.indexOf("jobs:"), stepsIndex);
		expect(jobHeader).not.toContain("VERCEL_TOKEN");
		expect(jobHeader).not.toContain("VERCEL_PROTECTION_BYPASS_SECRET");
	});

	it("delivery.previewCheck verifies deployment ownership against vercel-project before attaching the bypass header", () => {
		const previewCheck = REUSABLE_WORKFLOWS["check-preview"]!;
		// Review on #1032: a bare *.vercel.app hostname proves nothing on its
		// own -- anyone can register their own Vercel project. --vercel-project
		// is what `check resolved` gates the bypass header on (see
		// packages/cli/src/commands/monitoring-run-resolved.ts); forwarding
		// it is what makes that gate reachable at all from this workflow.
		expect(previewCheck).toMatch(/vercel-project:\s*\n\s*description:/);
		// Not gated on author trust (sourcery review on #1058's first
		// attempt) -- it's the project id, not a secret. Clearing it for
		// an untrusted deployment would make resolveVercelBypassHeaders
		// treat "no project given" as trivially verified instead of
		// failing -- see the dedicated untrusted-path test below.
		expect(previewCheck).toContain("--vercel-project=${{ inputs.vercel-project }}");
	});

	it("delivery.previewCheck derives author trust itself, not from the attacker-controllable deployment payload (holocron#1057/#1058)", () => {
		const previewCheck = REUSABLE_WORKFLOWS["check-preview"]!;
		// Sourcery review on #1056: confirmed live (runtime logs) that
		// Vercel forwards x-vercel-protection-bypass straight through to
		// the deployed function -- an untrusted PR's own code could read
		// and exfiltrate it off its own incoming request. Project-ownership
		// verification alone doesn't help, since the deployment
		// legitimately belongs to the protected project.
		//
		// First attempt (#1058) carried a value through the deployment's
		// `payload` field instead -- sourcery review caught that anyone
		// with `deployments: write` (the same precondition already needed
		// to create a deployment_status event at all) can set that field
		// to whatever they like on their own crafted deployment, forging
		// trust regardless of who actually authored the code. Fixed by
		// deriving trust here, from data this step verifies itself: which
		// real PR `inputs.sha` belongs to, then that PR's real author's
		// current push-access level.
		expect(previewCheck).not.toContain("github.event.deployment.payload");
		expect(previewCheck).toMatch(
			/id: trust[\s\S]*repos\/\$\{GITHUB_REPOSITORY\}\/commits\/\$\{SHA\}\/pulls[\s\S]*repos\/\$\{GITHUB_REPOSITORY\}\/collaborators\/\$\{author\}\/permission/
		);
		// Fail-closed: anything other than admin/maintain/write sets
		// trusted=false, including a missing/unrecognized permission --
		// and the wildcard arm itself is asserted explicitly, not just
		// the allowlisted one, so a mutation flipping it to `true` would
		// fail this test (sourcery review on #1058's first attempt).
		expect(previewCheck).toMatch(/admin \| maintain \| write\) trusted=true ;;/);
		expect(previewCheck).toMatch(/\*\) trusted=false ;;/);
		expect(previewCheck).toContain(
			"VERCEL_TOKEN: ${{ steps.trust.outputs.trusted == 'true' && secrets.VERCEL_TOKEN || '' }}"
		);
		expect(previewCheck).toContain(
			"VERCEL_PROTECTION_BYPASS_SECRET: ${{ steps.trust.outputs.trusted == 'true' && secrets.VERCEL_PROTECTION_BYPASS_SECRET || '' }}"
		);
		// The trust step must run before the step it gates.
		expect(previewCheck.indexOf("id: trust")).toBeLessThan(previewCheck.indexOf("id: resolve"));
	});

	it("delivery.previewCheck fails an untrusted deployment outright, rather than letting an unverified response report green (holocron#1058)", () => {
		const previewCheck = REUSABLE_WORKFLOWS["check-preview"]!;
		// Sourcery review: the first attempt cleared --vercel-project
		// itself for an untrusted deployment, which made
		// resolveVercelBypassHeaders treat "no project given" as
		// trivially verified (its own early-return for an omitted
		// project) and still issue the real request with no bypass
		// header -- a check with no status-code assertion could pass on
		// Vercel's own 3xx protection redirect, reporting green without
		// ever reaching the app. vercel-project is never gated on trust
		// (it isn't a secret); only the two real secrets are, asserted in
		// the test above. Untrusted + a configured vercel-project then
		// means VERCEL_TOKEN is empty while vercel-project is not --
		// resolveVercelBypassHeaders's "project given but no token"
		// branch, which fails the check before any request is issued at
		// all (covered at the unit level by
		// monitoring-run-resolved.test.ts's "no Vercel token is
		// available" case) -- rather than a trust-gated project id that
		// would skip verification outright for an untrusted deployment.
		const runResolvedStep = previewCheck.split(/\n(?= {6}- )/).find((s) => s.includes("command: check resolved"))!;
		expect(runResolvedStep).not.toMatch(/vercel-project=\$\{\{[^}]*trust[^}]*\}\}/);
	});

	it("delivery.previewCheck checks out the deployed commit explicitly, not the default branch", () => {
		const previewCheck = REUSABLE_WORKFLOWS["check-preview"]!;
		expect(previewCheck).toMatch(/sha:\s*\n\s*description:/);
		expect(previewCheck).toMatch(
			/actions\/checkout@[^\n]+\n\s+name: Checkout repository\n\s+with:\n\s+ref: \$\{\{ inputs\.sha \}\}/
		);
	});

	it("delivery.previewCheck's cwd input defaults to the repo root for a single-package repo", () => {
		const previewCheck = REUSABLE_WORKFLOWS["check-preview"]!;
		expect(previewCheck).toMatch(
			/cwd:\s*\n\s*description:[^\n]*\n\s*required: false\n\s*type: string\n\s*default: "\."/
		);
	});

	describe("deploy-preview cleans up when the PR closes (holocron#1021)", () => {
		const previewDeploy = REUSABLE_WORKFLOWS["deploy-preview"]!;
		const job = (id: string) => {
			const start = previewDeploy.indexOf(`\n  ${id}:\n`);
			expect(start).toBeGreaterThan(-1);
			const rest = previewDeploy.slice(start + 1);
			const next = rest.slice(1).search(/\n {2}[a-z][\w-]*:\n/);
			return next === -1 ? rest : rest.slice(0, next + 1);
		};

		it("never deploys or reports a closed PR", () => {
			expect(job("deploy")).toContain("${{ github.event.action != 'closed' && (");
			expect(job("report")).toContain("github.event.action != 'closed'");
		});

		it("runs its cleanup job only on a closed PR", () => {
			expect(job("cleanup")).toContain("if: ${{ github.event.action == 'closed' }}");
		});

		it("tags the preview with the PR it belongs to, in the deploy job's environment", () => {
			expect(job("deploy")).toContain(
				"HOLOCRON_PREVIEW_KEY: ${{ github.event.repository.name }}-pr-${{ github.event.pull_request.number }}"
			);
		});

		it("takes the Vercel project to look in as an input, so the cleanup only ever searches that project", () => {
			expect(previewDeploy).toMatch(/\n {6}project:\n[\s\S]*?required: false\n[\s\S]*?default: ""/);
			expect(job("cleanup")).toContain("--project=${{ inputs.project }}");
		});

		it("runs the base branch's CLI, never the PR's, with the Vercel token", () => {
			const cleanup = job("cleanup");
			expect(cleanup).toContain("ref: ${{ github.event.pull_request.base.sha }}");
			expect(cleanup).not.toContain("pull_request.head.sha");
			expect(cleanup).toContain("persist-credentials: false");
			expect(cleanup).toContain("VERCEL_TOKEN: ${{ secrets.HOLOCRON_VERCEL_TOKEN || secrets.VERCEL_TOKEN }}");
		});

		it("deletes through `holocron deploy cleanup-preview`, for the closed PR, with no prompt", () => {
			const cleanup = job("cleanup");
			expect(cleanup).toContain("command: deploy cleanup-preview ${{ github.event.pull_request.number }}");
			expect(cleanup).toMatch(/args: [^\n]*--yes/);
			expect(cleanup).toContain("--repo=${{ github.repository }}");
			expect(cleanup).toContain("--cwd=${{ inputs.cwd }}");
		});

		it("is a quiet no-op when there is no token (a fork PR never had a preview made) or no project", () => {
			const cleanup = job("cleanup");
			expect(cleanup).toContain('elif [ -z "$VERCEL_TOKEN" ]; then');
			expect(cleanup).toContain("::notice title=No previews deleted::");
			expect(cleanup).toContain("::warning title=No previews deleted::");
			expect(cleanup).toContain("if: ${{ steps.needs.outputs.ready == 'true' }}");
		});

		it("marks the GitHub deployments inactive only after the previews were deleted, and never deletes them", () => {
			const cleanup = job("cleanup");
			expect(cleanup).toContain("if: ${{ steps.cleanup.outcome == 'success' }}");
			expect(cleanup).toContain("--field state=inactive");
			expect(cleanup).not.toContain("--method DELETE");
		});

		it("fails the job when a deployment could not be listed or marked, after trying every one", () => {
			const cleanup = job("cleanup");
			expect(cleanup).toContain('echo "::error::could not list the GitHub deployments');
			expect(cleanup).toMatch(/could not mark deployment \$\{deploy_id\} inactive"\n\s+failed=1/);
			expect(cleanup).toContain('exit "$failed"');
		});

		it("calls no API directly: Vercel goes through the CLI and its client", () => {
			expect(job("cleanup")).not.toContain("curl");
			expect(job("cleanup")).not.toContain("api.vercel.com");
		});
	});

	it("delivery.previewDeploy never carries trust data through the deployment payload (holocron#1058 follow-up)", () => {
		const previewDeploy = REUSABLE_WORKFLOWS["deploy-preview"]!;
		// A deployment's `payload` field is attacker-controllable by
		// anyone with `deployments: write` -- the same precondition
		// already needed to create a deployment_status event at all --
		// so a value carried through it (sourcery review on #1058's
		// first attempt: payload.author_association, later
		// payload.collaborator_permission) could be forged on a crafted
		// deployment regardless of who actually authored the code.
		// delivery.previewCheck now derives trust itself instead (see
		// its own dedicated test) -- this deployment's payload carries
		// nothing for it to trust.
		expect(previewDeploy).not.toContain("payload:");
		expect(previewDeploy).not.toContain("author_association");
		expect(previewDeploy).not.toContain("collaborator_permission");
	});

	it("delivery.previewDeploy leaves a visible notice when a fork PR has no deploy credentials (holocron#1027)", () => {
		const previewDeploy = REUSABLE_WORKFLOWS["deploy-preview"]!;
		// Matched as the actual if/then/else/fi structure, not two
		// independent substring checks -- those would each still pass
		// (false green) if the notice moved into the token-present
		// branch, or outside the branch entirely (holocron#1027 review).
		const credsBlock = previewDeploy.match(
			/if \[ -n "\$VERCEL_TOKEN" \]; then\n([\s\S]*?)\n\s*else\n([\s\S]*?)\n\s*fi/
		);
		expect(credsBlock).not.toBeNull();
		const [, tokenPresentBody, tokenMissingBody] = credsBlock!;
		// A log annotation, not an API write (checks/comments) -- the only
		// thing available from this step: a fork-triggered pull_request
		// run never gets a write-scoped token, regardless of permissions:,
		// so there's no way to post either from here.
		expect(tokenMissingBody).toContain('echo "::notice title=No preview deployed::');
		// Never fires, and so never adds noise, for an ordinary same-repo
		// PR that has the secret.
		expect(tokenPresentBody).not.toContain("::notice");
	});

	it("the audit-derived tasks each run through the holocron action, decomposed into separate workflows", () => {
		const build = REUSABLE_WORKFLOWS["measure:bundle"]!;
		expect(build).toMatch(/task: build/);

		const knip = REUSABLE_WORKFLOWS["lint:unused"]!;
		expect(knip).toMatch(/task: lint:unused/);

		const performance = REUSABLE_WORKFLOWS["test:perf"]!;
		expect(performance).toMatch(/task: test:perf\n\s+args: --config=/);
		expect(performance).toContain(
			"LHCI_GITHUB_APP_TOKEN: ${{ secrets.HOLOCRON_LIGHTHOUSE_TOKEN || secrets.LHCI_GITHUB_APP_TOKEN }}"
		);
	});

	it("the bot identity is written in the git-identity action only, and the workflows that commit call it", () => {
		expect(REUSABLE_ACTIONS["git-identity/action"]).toContain(
			"41898282+github-actions[bot]@users.noreply.github.com"
		);
		for (const id of ["release", "sync-templates"]) {
			expect(REUSABLE_WORKFLOWS[id]).toContain("uses: theholocron/holocron/ci/actions/git-identity@ci-v1");
			expect(REUSABLE_WORKFLOWS[id]).not.toContain("41898282");
		}
	});

	it("the sync workflows take the org from the run, not from a literal", () => {
		for (const id of ["release", "sync-templates", "sync-repo", "sync-dispatch"]) {
			const code = REUSABLE_WORKFLOWS[id]!.replace(/^\s*#.*$/gm, "");
			// a hosted reference (the frozen copies, or `ci-v1` in holocron) is the one place the org is spelled
			expect(code).not.toMatch(
				/(?<![\w@/-])theholocron\/(?!\.github\/\.github\/|holocron\/(?:ci\/actions|\.github\/workflows)\/)/
			);
		}
		expect(REUSABLE_WORKFLOWS["sync-templates"]).toContain("format('{0}/.github', github.repository_owner)");
	});

	it("the lint-derived tasks each run through the holocron action, decomposed into separate workflows", () => {
		expect(REUSABLE_WORKFLOWS["lint:code"]).toMatch(/task: lint:code/);
		expect(REUSABLE_WORKFLOWS["lint:editorconfig"]).toMatch(/task: lint:editorconfig/);
		expect(REUSABLE_WORKFLOWS["lint:markdown"]).toMatch(/task: lint:markdown/);
		// prettier is the `format` action, called by the static analysis workflow
		expect(REUSABLE_WORKFLOWS["lint:code"]).toContain("uses: theholocron/holocron/ci/actions/format@ci-v1");
		expect(REUSABLE_WORKFLOWS["lint:data"]).toMatch(/task: lint:data/);
		// the OpenAPI lint runs Spectral itself, from its inputs, and fails closed (#3346)
		const openapi = REUSABLE_WORKFLOWS["lint:openapi"]!;
		expect(openapi).toContain('npm install -g "@stoplight/spectral-cli@${SPECTRAL_VERSION}"');
		expect(openapi).toContain('spectral lint --ruleset "$ruleset" --fail-severity "$FAIL_SEVERITY" "$SPEC"');
		expect(openapi).toContain('bash -e -o pipefail -c "$PREPARE"');
		expect(openapi).toMatch(/SPECTRAL_VERSION: \d+\.\d+\.\d+\n/);
		expect(openapi).not.toMatch(/continue-on-error/);
		// the secret scan runs betterleaks itself over the whole history (#1573), not through the holocron action
		expect(REUSABLE_WORKFLOWS["scan:secrets"]).toContain("betterleaks git");
		// commitlint and the repo-validation scripts have no local runner — they
		// don't go through the holocron composite action at all.
		expect(REUSABLE_WORKFLOWS["lint:commits"]).toContain("commitlint --from");
		// --config <resolved shared path> (config-resolution workstream, #676),
		// guarded so it falls back to auto-discovery when the shared package
		// isn't installed.
		expect(REUSABLE_WORKFLOWS["lint:commits"]).toContain(
			'COMMITLINT_CONFIG="node_modules/@theholocron/commitlint-config/dist/index.js"'
		);
		expect(REUSABLE_WORKFLOWS["lint:commits"]).toContain('if [ -f "$COMMITLINT_CONFIG" ]; then');
		expect(REUSABLE_WORKFLOWS["validate:specs"]).toMatch(/task: validate:specs\n/);
		expect(REUSABLE_WORKFLOWS["validate:docs"]).toMatch(/task: validate:docs\n/);
		// one job and one check per leaf: no `job:` switch, no registry job, no `Conclusion` fan-in
		for (const id of ["validate:specs", "validate:docs"]) {
			expect(REUSABLE_WORKFLOWS[id]).not.toMatch(/\n\s+job:/);
			expect(REUSABLE_WORKFLOWS[id]).not.toContain("Conclusion");
			expect(REUSABLE_WORKFLOWS[id]).not.toContain("needs:");
		}
	});

	it("no reusable workflow invokes the super-linter action anymore (D12)", () => {
		for (const wf of Object.values(REUSABLE_WORKFLOWS)) {
			expect(wf).not.toContain("super-linter/super-linter");
		}
	});
});

describe("REUSABLE_WORKFLOWS['publish-wiki'] — preview deployment widget", () => {
	const wiki = REUSABLE_WORKFLOWS["publish-wiki"]!;

	it("reads the preview URL from Fern's output, not a constructed string", () => {
		expect(wiki).toContain("id: preview");
		expect(wiki).toMatch(/grep -o\w*E ["']https:\/\/\[a-z0-9\.-\]\+\\\.docs\\\.buildwithfern\\\.com/);
		expect(wiki).toContain('echo "url=$url" >> "$GITHUB_OUTPUT"');
	});

	it("no longer gates the deployment step on fern-org, and keeps it as a fallback only", () => {
		// the step runs for every preview now …
		expect(wiki).toMatch(/Report preview URL\n\s+if: \$\{\{ inputs\.preview && inputs\.preview-id != '' \}\}/);
		// … using the captured URL, falling back to the fern-org construction
		expect(wiki).toContain('PREVIEW_URL="$CAPTURED_URL"');
		expect(wiki).toContain('if [ -z "$PREVIEW_URL" ] && [ -n "$FERN_ORG" ]; then');
	});

	it("keeps the fern-org / base-path inputs (callers still pass them) but marks them deprecated", () => {
		expect(wiki).toMatch(/^\s+fern-org:/m);
		expect(wiki).toMatch(/^\s+base-path:/m);
		expect(wiki).toMatch(/fern-org:\n\s+description: >\n\s+DEPRECATED/);
	});
});

describe("REUSABLE_WORKFLOWS['check-notify'] — the end-to-end notification check", () => {
	const wf = REUSABLE_WORKFLOWS["check-notify"]!;

	it("is registered and reusable", () => {
		expect(wf).toMatch(/^name: Notify Check/);
		expect(wf).toContain("workflow_call:");
	});

	it("lists the default channels as objects that name their own secret, with only alerts marked to ping", () => {
		const folded = /default: >-\n([\s\S]*?)\n {4}secrets:/.exec(wf)![1]!.replace(/\s*\n\s*/g, " ");
		const channels = JSON.parse(folded) as Array<{ name: string; secret: string; mention?: boolean }>;
		expect(channels.map((c) => c.name)).toEqual([
			"sync",
			"alerts",
			"errors",
			"uptime",
			"releases",
			"deploys",
			"rules",
			"welcome",
		]);
		for (const c of channels) expect(c.secret).toBe(`HOLOCRON_NOTIFY_WEBHOOK_${c.name.toUpperCase()}`);
		expect(channels.filter((c) => c.mention).map((c) => c.name)).toEqual(["alerts"]);
	});

	it("leaves out ideas, holonet and dev, and says why", () => {
		const folded = /default: >-\n([\s\S]*?)\n {4}secrets:/.exec(wf)![1]!;
		for (const channel of ["ideas", "holonet", "dev"]) expect(folded).not.toContain(`"name":"${channel}"`);
		expect(wf).toMatch(/`ideas` is a forum/);
		expect(wf).toMatch(/`holonet` is the doctor's own test channel/);
		expect(wf).toMatch(/`dev` is for people/);
	});

	it("declares every default channel's webhook secret plus the role secret, for callers that pass secrets explicitly", () => {
		for (const channel of ["SYNC", "ALERTS", "ERRORS", "UPTIME", "RELEASES", "DEPLOYS", "RULES", "WELCOME"]) {
			expect(wf).toContain(`HOLOCRON_NOTIFY_WEBHOOK_${channel}:`);
		}
		expect(wf).toContain("HOLOCRON_NOTIFY_ALERT_ROLE:");
	});

	it("posts to each channel with the strict notify action, so one bad channel fails its own job and not the others", () => {
		expect(wf).toContain("fail-fast: false");
		expect(wf).toContain("theholocron/holocron/ci/actions/notify@ci-v1");
		expect(wf).toContain('strict: "true"');
		expect(wf).toContain("fromJSON(inputs.channels)");
	});

	it("reads each channel's webhook from the secret the channel names, not one derived from its name", () => {
		expect(wf).toContain("webhook: ${{ secrets[matrix.channel.secret] }}");
		expect(wf).not.toContain("format('HOLOCRON_NOTIFY_WEBHOOK_");
	});

	it("pings the role only on channels marked mention, and requires the role id there instead of passing quietly", () => {
		expect(wf).toMatch(/mention: \$\{\{ matrix\.channel\.mention && secrets\.HOLOCRON_NOTIFY_ALERT_ROLE/);
		expect(wf).toContain("name: Require the alert role id");
		expect(wf).toContain("if: matrix.channel.mention");
		expect(wf).toContain("HOLOCRON_NOTIFY_ALERT_ROLE is not set");
	});

	it("runs with no token permissions", () => {
		expect(wf).toContain("permissions: {}");
	});
});

describe("REUSABLE_WORKFLOWS['sync-repo'] — the role id comes from a secret", () => {
	it("mentions the role through secrets, not variables, and declares the secret", () => {
		const wf = REUSABLE_WORKFLOWS["sync-repo"]!;
		expect(wf).toContain("HOLOCRON_NOTIFY_ALERT_ROLE:");
		expect(wf).toContain("mention: ${{ secrets.HOLOCRON_NOTIFY_ALERT_ROLE }}");
		expect(wf).not.toContain("vars.HOLOCRON_NOTIFY_ALERT_ROLE");
	});
});

describe("REUSABLE_WORKFLOWS['sync-repo'] — the summary of a successful sync (#457)", () => {
	const wf = REUSABLE_WORKFLOWS["sync-repo"]!;

	it("takes the log of the sync step and posts the counts with the sync PR", () => {
		expect(wf).toMatch(/- name: Run holocron sync\n\s+id: sync\n/);
		expect(wf).toContain("LOG_FILE: ${{ steps.sync.outputs.log-file }}");
		expect(wf).toContain("steps.summary.outputs.counts != '' && format(' ({0})', steps.summary.outputs.counts)");
	});

	it("posts to the sync channel when the run changed nothing, so a successful sync is not silent", () => {
		expect(wf).toMatch(
			/name: Notify that the sync had nothing to change\n\s+if: steps\.auto-commit\.outputs\.changes-detected != 'true' && steps\.summary\.outputs\.counts != ''\n\s+with:\n\s+webhook: \$\{\{ secrets\.HOLOCRON_NOTIFY_WEBHOOK_SYNC \}\}/
		);
	});

	describe("the summary step's shell", () => {
		/** The "Summarise the sync" script, run over a sample log; returns the `counts` output and the step summary. */
		function summarise(log: string) {
			const start = wf.indexOf("      - name: Summarise the sync\n");
			const script = wf
				.slice(start)
				.split("        run: |\n")[1]!
				.split("\n")
				.filter((line, i, all) => i < all.findIndex((l) => l !== "" && !l.startsWith("          ")))
				.map((line) => line.slice(10))
				.join("\n");
			const dir = mkdtempSync(join(tmpdir(), "astromech-sync-summary-"));
			const files = { log: join(dir, "log"), out: join(dir, "out"), summary: join(dir, "summary") };
			writeFileSync(files.log, log);
			writeFileSync(files.out, "");
			writeFileSync(files.summary, "");
			// No profile or rc file: a shell hook that replaces the shell (an `exec` in `~/.bashrc`) would leave the step doing nothing.
			const result = spawnSync("bash", ["--noprofile", "--norc", "-e", "-c", script], {
				env: {
					PATH: process.env.PATH,
					LOG_FILE: files.log,
					GITHUB_OUTPUT: files.out,
					GITHUB_STEP_SUMMARY: files.summary,
				},
				encoding: "utf8",
			});
			return {
				status: result.status,
				out: readFileSync(files.out, "utf8"),
				summary: readFileSync(files.summary, "utf8"),
			};
		}

		it("takes the closing line of the sync, with the colour codes and the indent stripped", () => {
			const plain = summarise("→ source\n    ✓ write README.md\n\n  80 ok, 0 fail, 3 skipped\n");
			expect(plain).toEqual({
				status: 0,
				out: "counts=80 ok, 0 fail, 3 skipped\n",
				summary: "Sync: 80 ok, 0 fail, 3 skipped\n",
			});
			const coloured = summarise("  \u001b[1m12 ok, 1 fail, 0 skipped\u001b[0m\n");
			expect(coloured.out).toBe("counts=12 ok, 1 fail, 0 skipped\n");
		});

		it("uses the last such line, and gives an empty count, without failing the step, when there is none", () => {
			expect(summarise("1 ok, 0 fail, 0 skipped\n2 ok, 0 fail, 0 skipped\n").out).toBe(
				"counts=2 ok, 0 fail, 0 skipped\n"
			);
			expect(summarise("nothing useful\n")).toEqual({ status: 0, out: "counts=\n", summary: "" });
		});
	});
});

describe("delivery.publish.yml version groups", () => {
	const wf = REUSABLE_WORKFLOWS["release"]!;

	it("takes an optional `group` string input, empty by default", () => {
		expect(wf).toMatch(/\n {6}group:\n(?: {8}.*\n)*? {8}type: string\n {8}required: false\n {8}default: ""\n/);
	});

	it("hands the group to the release config as RELEASE_GROUP", () => {
		expect(wf).toContain("RELEASE_GROUP: ${{ inputs.group }}");
	});

	it("releases a group from the branch's current tip, and an ungrouped repo from the triggering commit", () => {
		expect(wf).toContain("ref: ${{ (inputs.group != '' || inputs.from-branch-tip) && github.ref || github.sha }}");
	});

	it("lets an ungrouped release start from the branch's tip too, off by default, for when the groups ran first", () => {
		expect(wf).toMatch(
			/\n {6}from-branch-tip:\n(?: {8}.*\n)*? {8}type: boolean\n {8}required: false\n {8}default: false\n/
		);
	});

	it("scopes every tag lookup to the group's `<group>-v*` tags, not just the release step's", () => {
		// A lookup is scoped by `"${MATCH[@]}"` (the release and Sentry steps) or by `--match "$MATCH"` (the announce job).
		expect(wf).not.toMatch(/git describe --tags --abbrev=0(?! "\$\{MATCH\[@\]\}"| --match "\$MATCH")/);
		expect(wf).toContain('git describe --tags --abbrev=0 --match "$MATCH" HEAD');
		expect(wf.match(/MATCH=\(--match "\$\{RELEASE_GROUP\}-v\*"\)/g)).toHaveLength(2);
	});

	describe("the release step's shell", () => {
		/** The Release step's script, with `npx semantic-release` standing in as a commit and a tag. */
		function runReleaseStep(group: string, tags: Record<string, string>, newTag: string) {
			const start = wf.indexOf("      - name: Release\n        id: release\n        run: |\n");
			const lines = wf.slice(start).split("        run: |\n")[1]!.split("\n");
			const end = lines.findIndex((line) => line !== "" && !line.startsWith("          "));
			const script = lines
				.slice(0, end)
				.map((line) => line.slice(10))
				.join("\n");
			const repo = mkdtempSync(join(tmpdir(), "astromech-release-step-"));
			const out = join(repo, "..", `${repo.split("/").pop()}.out`);
			writeFileSync(out, "");
			const git = (...args: string[]) =>
				execFileSync(
					"git",
					["-c", "core.hooksPath=/dev/null", "-c", "user.email=t@t", "-c", "user.name=t", ...args],
					{
						cwd: repo,
						encoding: "utf8",
						env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" },
					}
				).trim();
			git("init", "-q");
			const commits: Record<string, string> = {};
			for (const [name, tag] of Object.entries(tags)) {
				writeFileSync(join(repo, `${name}.txt`), name);
				git("add", "-A");
				git("commit", "-q", "-m", `feat: ${name}`);
				git("tag", tag);
				commits[tag] = git("rev-parse", "HEAD");
			}
			mkdirSync(join(repo, "x"), { recursive: true });
			const shim = `npx() { git -c core.hooksPath=/dev/null -c user.email=t@t -c user.name=t commit -q --allow-empty -m release; git tag ${newTag}; }\n`;
			const result = spawnSync("bash", ["-c", `set -eo pipefail\n${shim}${script}`], {
				cwd: repo,
				encoding: "utf8",
				env: {
					...process.env,
					GIT_CONFIG_GLOBAL: "/dev/null",
					GIT_CONFIG_SYSTEM: "/dev/null",
					GITHUB_OUTPUT: out,
					DRY_RUN: "false",
					RELEASE_GROUP: group,
				},
			});
			if (result.status !== 0) throw new Error(`release step exited ${result.status}: ${result.stderr}`);
			const outputs = Object.fromEntries(
				readFileSync(out, "utf8")
					.split("\n")
					.filter(Boolean)
					.map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1)])
			);
			return { outputs, commits };
		}

		it("takes `previous` from the group's own last tag, not the nearest tag of another group", () => {
			// utils is tagged after clients, so a bare `git describe` from the release commit finds utils
			const { outputs, commits } = runReleaseStep(
				"clients",
				{ a: "clients-v1.0.0", b: "utils-v2.0.0" },
				"clients-v1.1.0"
			);
			expect(outputs["previous"]).toBe(commits["clients-v1.0.0"]);
			expect(outputs["commit"]).toMatch(/^[0-9a-f]{40}$/);
			expect(outputs["channel"]).toBe("");
		});

		it("reads the channel of a group's prerelease tag past the group prefix", () => {
			const { outputs } = runReleaseStep("cli", { a: "cli-v5.0.0-alpha.1" }, "cli-v5.0.0-alpha.2");
			expect(outputs["channel"]).toBe("alpha");
		});

		it("skips a `deployed/<package>` tag, which is nearer after a deploy, for the ungrouped release", () => {
			const { outputs, commits } = runReleaseStep(
				"",
				{ a: "v1.0.0", b: "deployed/theholocron-sentinel" },
				"v1.1.0-alpha.1"
			);
			expect(outputs["previous"]).toBe(commits["v1.0.0"]);
			expect(outputs["channel"]).toBe("alpha");
		});

		it("keeps the ungrouped behavior: the nearest tag, `v` stripped for the channel", () => {
			const { outputs, commits } = runReleaseStep("", { a: "v1.0.0", b: "v1.1.0" }, "v1.2.0-alpha.1");
			expect(outputs["previous"]).toBe(commits["v1.1.0"]);
			expect(outputs["channel"]).toBe("alpha");
		});
	});
});

describe("REUSABLE_WORKFLOWS['reconcile-projects'] — the scheduled project board job", () => {
	const wf = REUSABLE_WORKFLOWS["reconcile-projects"]!;

	it("is a reusable workflow that takes the GitHub App's private key as an optional secret, and its id as a variable", () => {
		expect(wf).toContain("workflow_call:");
		expect(wf).toMatch(/SENTINEL_GITHUB_APP_PRIVATE_KEY:\n\s+description: .+\n\s+required: false/);
		expect(wf).toContain("app-id: ${{ vars.SENTINEL_GITHUB_APP_ID }}");
		expect(wf).toContain("private-key: ${{ secrets.SENTINEL_GITHUB_APP_PRIVATE_KEY }}");
	});

	it("never reads or declares the old App secret names, in any reusable workflow", () => {
		for (const text of Object.values(REUSABLE_WORKFLOWS)) {
			expect(text).not.toMatch(/\bSENTINEL_APP_ID\b/);
			expect(text).not.toMatch(/\bSENTINEL_APP_PRIVATE_KEY\b/);
		}
	});

	it("mints an installation token for the owner, with the organization Projects permission", () => {
		expect(wf).toContain("actions/create-github-app-token@");
		expect(wf).toContain("owner: ${{ github.repository_owner }}");
		expect(wf).toContain("permission-organization-projects: write");
	});

	it("reconciles, then checks the boards even when the reconcile step failed", () => {
		expect(wf.indexOf("command: reconcile project")).toBeGreaterThan(-1);
		expect(wf.indexOf("command: reconcile project")).toBeLessThan(wf.indexOf("command: doctor project"));
		expect(wf).toMatch(/name: Check the boards\n\s+if: \$\{\{ !cancelled\(\) \}\}/);
	});

	it("hands the token over in the environment, never on the command line", () => {
		expect(wf.match(/HOLOCRON_ORG_TOKEN: \$\{\{ steps\.app-token\.outputs\.token \}\}/g)).toHaveLength(2);
		expect(wf).not.toMatch(/--token/);
	});

	it("runs one at a time and only reads the repository", () => {
		expect(wf).toContain("group: reconcile-projects");
		expect(wf).toContain("cancel-in-progress: false");
		expect(wf).toContain("contents: read");
	});
});

describe("REUSABLE_WORKFLOWS['reconcile-ci'] — the scheduled sweep of the ci aggregate (SPEC-0099)", () => {
	const wf = REUSABLE_WORKFLOWS["reconcile-ci"]!;

	it("is a reusable workflow that takes the App's key and the heartbeat URL, both optional, and reads the App's id as a variable", () => {
		expect(wf).toContain("workflow_call:");
		for (const name of ["SENTINEL_GITHUB_APP_PRIVATE_KEY", "HOLOCRON_HEARTBEAT_RECONCILE_CI"]) {
			expect(wf).toMatch(new RegExp(`${name}:\\n\\s+description: .+\\n\\s+required: false`));
		}
		expect(wf).toContain("app-id: ${{ vars.SENTINEL_GITHUB_APP_ID }}");
	});

	it("mints an installation token narrowed to checks: write, pull_requests: read and statuses: read, and no other permission", () => {
		expect(wf).toContain("actions/create-github-app-token@");
		expect(wf).toContain("permission-checks: write");
		expect(wf).toContain("permission-pull-requests: read");
		expect(wf).toContain("permission-statuses: read");
		expect(wf.match(/permission-[a-z-]+:/g)).toHaveLength(3);
	});

	it("runs the command with a ten minute grace and hands the token over in the environment, never on the command line", () => {
		expect(wf).toContain("command: reconcile ci --max-age 10");
		expect(wf).toContain("HOLOCRON_ADMIN_TOKEN: ${{ steps.app-token.outputs.token }}");
		expect(wf).not.toMatch(/--token/);
	});

	it("runs one at a time, only reads the repository, and pings its heartbeat last, without failing the job", () => {
		expect(wf).toContain("group: reconcile-ci");
		expect(wf).toContain("cancel-in-progress: false");
		expect(wf).toContain("contents: read");
		const ping = wf.indexOf("- name: Ping the heartbeat");
		expect(ping).toBeGreaterThan(wf.indexOf("command: reconcile ci"));
		expect(wf.slice(ping)).toContain("secrets.HOLOCRON_HEARTBEAT_RECONCILE_CI");
		expect(wf.slice(ping)).toContain("::warning::The heartbeat ping failed.");
	});
});

describe("REUSABLE_WORKFLOWS['sync-incidents'] — the status page incident mirror (#2366)", () => {
	const wf = REUSABLE_WORKFLOWS["sync-incidents"]!;

	it("is a reusable workflow that takes a dry-run input and the two tokens and the heartbeat URL, all optional", () => {
		expect(wf).toContain("workflow_call:");
		expect(wf).toMatch(/dry-run:\n\s+description: .+\n\s+type: boolean/);
		for (const name of [
			"HOLOCRON_CHECKLY_TOKEN",
			"HOLOCRON_DISCORD_BOT_TOKEN",
			"HOLOCRON_HEARTBEAT_SYNC_INCIDENTS",
		]) {
			expect(wf).toMatch(new RegExp(`${name}:\\n\\s+description: .+\\n\\s+required: false`));
		}
	});

	it("does nothing but warn unless both tokens are set, and hands them over in the environment, never the command line", () => {
		expect(wf).toContain("HOLOCRON_CHECKLY_TOKEN: ${{ secrets.HOLOCRON_CHECKLY_TOKEN }}");
		expect(wf).toContain("HOLOCRON_DISCORD_BOT_TOKEN: ${{ secrets.HOLOCRON_DISCORD_BOT_TOKEN }}");
		expect(wf).toContain("Warn that a token is missing");
		expect(wf).not.toMatch(/--token/);
	});

	it("syncs with --yes, only a dry run on request, one run at a time, with read-only repository access", () => {
		expect(wf).toContain("sync incidents --yes");
		expect(wf).toContain("sync incidents --dry-run");
		expect(wf).toContain("group: sync-incidents");
		expect(wf).toContain("cancel-in-progress: false");
		expect(wf).toContain("contents: read");
		expect(wf).not.toContain("contents: write");
	});

	it("pings its heartbeat last, never for a dry run, and a failed ping is a warning", () => {
		const ping = wf.indexOf("- name: Ping the heartbeat");
		expect(ping).toBeGreaterThan(wf.indexOf("sync incidents --yes"));
		expect(wf.slice(ping)).toContain("env.DRY_RUN != 'true'");
		expect(wf.slice(ping)).toContain("secrets.HOLOCRON_HEARTBEAT_SYNC_INCIDENTS");
		expect(wf.slice(ping)).toContain("::warning::The heartbeat ping failed.");
	});
});

describe("REUSABLE_WORKFLOWS['sync-prs'] — the pull request post sync (#2853)", () => {
	const wf = REUSABLE_WORKFLOWS["sync-prs"]!;

	it("is a reusable workflow that takes a dry-run input and the bot and pull request tokens, both optional", () => {
		expect(wf).toContain("workflow_call:");
		expect(wf).toMatch(/dry-run:\n\s+description: .+\n\s+type: boolean/);
		for (const name of ["HOLOCRON_DISCORD_BOT_TOKEN", "HOLOCRON_PULLS_TOKEN"]) {
			expect(wf).toMatch(new RegExp(`${name}:\\n\\s+description: .+\\n\\s+required: false`));
		}
	});

	it("does nothing but warn without the bot token, reads GitHub with the run's own token as a fallback, never on the command line", () => {
		expect(wf).toContain("HOLOCRON_DISCORD_BOT_TOKEN: ${{ secrets.HOLOCRON_DISCORD_BOT_TOKEN }}");
		expect(wf).toContain("HOLOCRON_PULLS_TOKEN: ${{ secrets.HOLOCRON_PULLS_TOKEN || github.token }}");
		expect(wf).toContain("Warn that the Discord token is missing");
		expect(wf).not.toMatch(/--token/);
	});

	it("syncs with --yes, only a dry run on request, one run at a time, with read-only repository access", () => {
		expect(wf).toContain("sync prs --yes");
		expect(wf).toContain("sync prs --dry-run");
		expect(wf).toContain("group: sync-prs");
		expect(wf).toContain("cancel-in-progress: false");
		expect(wf).toContain("contents: read");
		expect(wf).not.toContain("contents: write");
	});
});

describe("REUSABLE_WORKFLOWS['open-incident'] — the manual status page incident (#2591)", () => {
	const wf = REUSABLE_WORKFLOWS["open-incident"]!;

	it("is a reusable workflow with the incident inputs and one optional token", () => {
		expect(wf).toContain("workflow_call:");
		expect(wf).toMatch(/title:\n\s+description: .+\n\s+type: string\n\s+required: true/);
		for (const name of ["page", "status", "components", "message"]) {
			expect(wf).toMatch(new RegExp(`\\n      ${name}:\\n\\s+description: .+\\n\\s+type: string`));
		}
		expect(wf).toMatch(/notify:\n\s+description: .+\n\s+type: boolean/);
		expect(wf).toMatch(/HOLOCRON_CHECKLY_TOKEN:\n\s+description: .+\n\s+required: false/);
	});

	it("hands every input over in the environment, never in the script text", () => {
		for (const name of ["TITLE", "PAGE", "STATUS", "COMPONENTS", "MESSAGE", "NOTIFY"]) {
			expect(wf).toContain(`${name}: \${{ inputs.`);
		}
		const script = wf.slice(wf.indexOf("- name: Open the incident"));
		expect(script).not.toContain("${{ inputs");
		expect(script).toContain('"$TITLE"');
		expect(wf).not.toMatch(/--token/);
	});

	it("opens with --yes, only from the default branch, one run at a time, with read-only repository access", () => {
		expect(wf).toContain("new incident");
		expect(wf).toContain("--yes");
		expect(wf).toContain("github.ref == format('refs/heads/{0}', github.event.repository.default_branch)");
		expect(wf).not.toContain("github.ref_name");
		expect(wf).toContain("group: open-incident");
		expect(wf).toContain("cancel-in-progress: false");
		expect(wf).toContain("contents: read");
		expect(wf).not.toContain("contents: write");
	});

	it("keeps the key out of the checkout, the setup and the build, and refuses a title that starts with a dash", () => {
		expect(wf).toContain("HAS_TOKEN: ${{ secrets.HOLOCRON_CHECKLY_TOKEN != '' }}");
		const open = wf.indexOf("- name: Open the incident");
		expect(wf.slice(0, open)).not.toContain("HOLOCRON_CHECKLY_TOKEN: ${{ secrets");
		expect(wf.slice(open)).toContain("HOLOCRON_CHECKLY_TOKEN: ${{ secrets.HOLOCRON_CHECKLY_TOKEN }}");
		expect(wf.slice(open)).toContain("must not start with a dash");
	});

	it("does nothing but warn without the token, passes --no-notify only when asked and prints the id in the summary", () => {
		expect(wf).toContain("Warn that the token is missing");
		expect(wf).toContain('if [ "$NOTIFY" = "false" ]; then args+=(--no-notify); fi');
		expect(wf).toContain("GITHUB_STEP_SUMMARY");
		expect(wf).toContain('exit "$code"');
	});
});

describe("REUSABLE_WORKFLOWS['sync-issues'] — the scheduled issue sync", () => {
	const wf = REUSABLE_WORKFLOWS["sync-issues"]!;

	it("takes the two endpoints (required), `since` (default 2d) and `both` (default false) as inputs", () => {
		expect(wf).toContain("workflow_call:");
		for (const name of ["from", "to"]) {
			expect(wf).toMatch(new RegExp(`${name}:\\n\\s+description: .+\\n\\s+type: string\\n\\s+required: true`));
		}
		expect(wf).toMatch(/since:\n\s+description: .+\n\s+type: string\n\s+required: false\n\s+default: 2d/);
		expect(wf).toMatch(/both:\n\s+description: .+\n\s+type: boolean\n\s+required: false\n\s+default: false/);
	});

	it("syncs one way, then the swapped way only when `both` is set, in the same job", () => {
		expect(wf).toContain("command: sync issues --yes --from ${{ inputs.from }} --to ${{ inputs.to }}");
		expect(wf).toMatch(
			/name: Sync issues, the other way\n\s+if: \$\{\{ inputs\.both \}\}\n\s+with:\n\s+command: sync issues --yes --from \$\{\{ inputs\.to \}\} --to \$\{\{ inputs\.from \}\}/
		);
		expect(wf.match(/^ {2}[a-z-]+:\n {4}name:/gm)).toHaveLength(1);
	});

	it("hands the tokens over in the environment, never on the command line", () => {
		expect(wf).toContain("HOLOCRON_LINEAR_TOKEN: ${{ secrets.HOLOCRON_LINEAR_TOKEN }}");
		expect(wf).toContain("HOLOCRON_ISSUES_TOKEN: ${{ secrets.HOLOCRON_ISSUES_TOKEN || github.token }}");
		expect(wf).not.toMatch(/--token/);
	});

	it("runs one at a time and may write issues", () => {
		expect(wf).toContain("group: sync-issues");
		expect(wf).toContain("cancel-in-progress: false");
		expect(wf).toContain("issues: write");
	});
});

describe("REUSABLE_WORKFLOWS['check-tokens'] — the scheduled token check", () => {
	const wf = REUSABLE_WORKFLOWS["check-tokens"]!;

	it("runs the task through the holocron action", () => {
		expect(wf).toMatch(/task: check-tokens/);
	});

	it("declares every GitHub token as an optional secret and hands each to the job as its env var", () => {
		for (const name of [
			"HOLOCRON_READ_TOKEN",
			"HOLOCRON_ISSUES_TOKEN",
			"HOLOCRON_SYNC_TOKEN",
			"HOLOCRON_RELEASE_TOKEN",
			"HOLOCRON_ADMIN_TOKEN",
			"HOLOCRON_SECRETS_TOKEN",
			"HOLOCRON_DEPLOY_TOKEN",
			"HOLOCRON_ORG_TOKEN",
			"HOLOCRON_USER_SYNC_TOKEN",
		]) {
			expect(wf).toMatch(new RegExp(`${name}:\\n\\s+description: .+\\n\\s+required: false`));
			expect(wf).toContain(`${name}: \${{ secrets.${name} }}`);
		}
	});

	it("only reads the repository", () => {
		expect(wf).toContain("contents: read");
		expect(wf).not.toMatch(/: write/);
	});
});

describe("REUSABLE_WORKFLOWS['doctor-tokens'] — the scheduled layer token check (#2158)", () => {
	const wf = REUSABLE_WORKFLOWS["doctor-tokens"]!;

	it("runs the task through the holocron action", () => {
		expect(wf).toMatch(/task: doctor-tokens/);
	});

	it("reads Environments through an optional 1Password service account, handed over in the environment", () => {
		expect(wf).toMatch(/HOLOCRON_OP_SERVICE_ACCOUNT_TOKEN:\n\s+description: .+\n\s+required: false/);
		expect(wf).toContain("OP_SERVICE_ACCOUNT_TOKEN: ${{ secrets.HOLOCRON_OP_SERVICE_ACCOUNT_TOKEN }}");
		expect(wf).toContain("1password/install-cli-action@");
		expect(wf).not.toMatch(/--token/);
	});

	it("hands the Axiom probe its dataset, since the runner has no other way to name one", () => {
		expect(wf).toContain("HOLOCRON_AXIOM_DATASET: ${{ vars.HOLOCRON_AXIOM_DATASET || vars.AXIOM_DATASET }}");
	});

	it("warns, and does not fail, when no service account is set", () => {
		expect(wf).toContain("if: ${{ env.OP_SERVICE_ACCOUNT_TOKEN == '' }}");
		expect(wf).toContain("::warning::");
	});

	it("only reads the repository", () => {
		expect(wf).toContain("contents: read");
		expect(wf).not.toMatch(/: write/);
	});
});

describe("organization variables are read by their HOLOCRON_ name first (#1864)", () => {
	it("maps vars.HOLOCRON_TURBO_TEAM onto TURBO_TEAM, with the bare variable as the fallback", () => {
		for (const id of ["build", "typecheck", "release"]) {
			expect(REUSABLE_WORKFLOWS[id]).toContain("TURBO_TEAM: ${{ vars.HOLOCRON_TURBO_TEAM || vars.TURBO_TEAM }}");
		}
	});

	it("never reads a bare synced variable without its HOLOCRON_ name in front", () => {
		const names = [
			"TURBO_TEAM",
			"SENTRY_ORG",
			"CLOUDFLARE_ACCOUNT_ID",
			"CLOUDFLARE_PAGES_PROJECT",
			"VERCEL_TEAM_ID",
		];
		for (const [id, text] of Object.entries(REUSABLE_WORKFLOWS)) {
			for (const name of names) {
				for (const m of text.matchAll(new RegExp(`(vars\\.HOLOCRON_${name} \\|\\| )?vars\\.${name}\\b`, "g"))) {
					expect(m[0], `${id} reads vars.${name}`).toBe(`vars.HOLOCRON_${name} || vars.${name}`);
				}
			}
		}
	});

	it("reads the PostHog key from vars.HOLOCRON_POSTHOG_PROJECT_TOKEN, then the bare variable", () => {
		for (const id of ["sync-templates", "sync-repo"]) {
			expect(REUSABLE_WORKFLOWS[id]).toContain(
				"HOLOCRON_POSTHOG_PROJECT_TOKEN: ${{ vars.HOLOCRON_POSTHOG_PROJECT_TOKEN || vars.POSTHOG_PROJECT_TOKEN }}"
			);
		}
	});
});

describe("organization secrets are read by their HOLOCRON_ name first (#1864)", () => {
	const cases: [string, string, string][] = [
		["release", "VERCEL_TOKEN", "HOLOCRON_VERCEL_TOKEN"],
		["deploy-preview", "VERCEL_TOKEN", "HOLOCRON_VERCEL_TOKEN"],
		["measure:bundle", "CODECOV_TOKEN", "HOLOCRON_CODECOV_UPLOAD_TOKEN"],
		["preview", "CLOUDFLARE_API_TOKEN", "HOLOCRON_CLOUDFLARE_TOKEN"],
		["test:perf", "LHCI_GITHUB_APP_TOKEN", "HOLOCRON_LIGHTHOUSE_TOKEN"],
	];

	it.each(cases)("%s maps the prefixed secret onto the bare name %s", (id, bare, prefixed) => {
		expect(REUSABLE_WORKFLOWS[id]).toContain(`${bare}: \${{ secrets.${prefixed} || secrets.${bare} }}`);
	});

	it.each([
		["release", "SENTRY_AUTH_TOKEN", "HOLOCRON_SENTRY_RELEASE_TOKEN"],
		["build", "TURBO_TOKEN", "HOLOCRON_TURBO_TOKEN"],
		["test:unit", "TURBO_TOKEN", "HOLOCRON_TURBO_TOKEN"],
	])("%s maps the prefixed secret onto the bare name %s (#1711)", (id, bare, prefixed) => {
		expect(REUSABLE_WORKFLOWS[id]).toContain(`${bare}: \${{ secrets.${prefixed} || secrets.${bare} }}`);
	});

	it("no reusable workflow reads a bare TURBO_TOKEN or SENTRY_AUTH_TOKEN secret without its HOLOCRON_ name first, and each declares both", () => {
		for (const [bare, prefixed] of [
			["TURBO_TOKEN", "HOLOCRON_TURBO_TOKEN"],
			["SENTRY_AUTH_TOKEN", "HOLOCRON_SENTRY_RELEASE_TOKEN"],
		] as const) {
			for (const text of Object.values(REUSABLE_WORKFLOWS)) {
				for (const m of text.matchAll(new RegExp(`secrets\\.${bare}\\b`, "g"))) {
					expect(text.slice(Math.max(0, m.index - `secrets.${prefixed} || `.length), m.index)).toBe(
						`secrets.${prefixed} || `
					);
				}
			}
			const declaring = Object.values(REUSABLE_WORKFLOWS).filter(
				(text) =>
					text.includes("workflow_call:") &&
					new RegExp(`^ {6}${bare}:\\n {8}(description|required)`, "m").test(text)
			);
			expect(declaring.length).toBeGreaterThan(0);
			for (const text of declaring) {
				expect(text).toMatch(new RegExp(`^ {6}${prefixed}:\\n {8}description: .+\\n {8}required: false`, "m"));
			}
		}
	});

	it("the thin check-preview caller maps both Vercel secrets onto the names the reusable declares", () => {
		const caller = WORKFLOW_TEMPLATES["check-preview"] as string;
		expect(caller).toContain("VERCEL_TOKEN: ${{ secrets.HOLOCRON_VERCEL_TOKEN || secrets.VERCEL_TOKEN }}");
		expect(caller).toContain(
			"VERCEL_PROTECTION_BYPASS_SECRET: ${{ secrets.HOLOCRON_VERCEL_PROTECTION_BYPASS_SECRET || secrets.VERCEL_PROTECTION_BYPASS_SECRET }}"
		);
	});
});
