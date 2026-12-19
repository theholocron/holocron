import { describe, expect, it } from "vitest";

import { inlineWorkflow } from "./inline-workflow.js";

const CALLER =
	[
		"name: build",
		"",
		"run-name: Build",
		"",
		"on: # yamllint disable-line rule:truthy",
		"  push:",
		"    branches: [main]",
		"",
		"permissions:",
		"  contents: read",
		"",
		"concurrency:",
		"  group: build",
		"  cancel-in-progress: false",
		"",
		"jobs:",
		"  build:",
		"    name: build",
		"    if: ${{ github.event_name == 'push' }}",
		"    uses: theholocron/holocron/.github/workflows/build.yml@ci-v1",
		"    with:",
		"      target: 'it''s'",
		"      count: 3",
		"      debug: true",
		"      ref: ${{ github.sha }}",
		"      # a comment inside the block",
		"      slug: plain value",
		"    secrets: inherit",
	].join("\n") + "\n";

const REUSABLE =
	[
		"name: Build",
		"",
		"on: # yamllint disable-line rule:truthy",
		"  workflow_call:",
		"    inputs:",
		"      target:",
		"        required: true",
		"        type: string",
		"      count:",
		"        default: 1",
		"        type: number",
		"      debug:",
		"        default: false",
		"        type: boolean",
		"      ref:",
		'        default: ""',
		"        type: string",
		"",
		"      slug:",
		"        default: x",
		"        type: string",
		"      environment:",
		"        default: preview",
		"        type: string",
		"      note:",
		"        type: string",
		"",
		"jobs:",
		"  first:",
		"    name: First",
		"    runs-on: ubuntu-latest",
		"    environment: ${{ inputs.environment }}",
		"    env:",
		"      SLUG: ${{ inputs.slug }}",
		"      TARGET: ${{ inputs.target }}",
		"      REF: ${{ inputs.ref }}",
		"      MIXED: ${{ inputs.count > 2 && inputs.debug }}",
		"      GONE: ${{ inputs.unknown }}",
		"      NOTE: ${{ inputs.note }}",
		"    steps:",
		"      - run: echo hi",
		"",
		"  second:",
		"    needs: first",
		"    runs-on: ubuntu-latest",
		"    steps:",
		"      - run: echo second",
		"",
		"  third:",
		"    runs-on: ubuntu-latest",
		"    if: ${{ inputs.debug }}",
		"    steps:",
		"      - run: echo third",
	].join("\n") + "\n";

describe("inlineWorkflow", () => {
	const out = inlineWorkflow(CALLER, REUSABLE, "build.yml");

	it("takes the caller's name, run-name, triggers, permissions and concurrency", () => {
		expect(out.startsWith("name: build\n\nrun-name: Build\n\non: # yamllint disable-line rule:truthy\n")).toBe(
			true
		);
		expect(out).toContain(
			"permissions:\n  contents: read\n\nconcurrency:\n  group: build\n  cancel-in-progress: false\n"
		);
		expect(out).not.toContain("workflow_call");
		expect(out).not.toContain("secrets: inherit");
		expect(out).toContain("# Inlined from build.yml");
	});

	it("fills each input from the caller's with, else its default", () => {
		expect(out).toContain("SLUG: ${{ 'plain value' }}".replace("${{ 'plain value' }}", "plain value"));
		expect(out).toContain("environment: preview");
		expect(out).toContain("TARGET: ${{ 'it''s' }}");
		expect(out).toContain("REF: ${{ github.sha }}");
		expect(out).toContain("MIXED: ${{ 3 > 2 && true }}");
	});

	it("leaves a token of an input the reusable does not declare, and gives an input with no default an empty string", () => {
		expect(out).toContain("GONE: ${{ inputs.unknown }}");
		expect(out).toContain("NOTE: ${{ '' }}");
	});

	it("puts the caller's if on the jobs that wait for none, and keeps a job's own if as the second half", () => {
		expect(out).toContain("  first:\n    name: First\n    if: ${{ github.event_name == 'push' }}\n");
		expect(out).toContain("  second:\n    needs: first\n    runs-on: ubuntu-latest\n");
		expect(out).toContain("    if: ${{ (github.event_name == 'push') && (true) }}\n");
	});

	it("settles a condition the caller's values made constant: a job or step that can never run is gone, a true condition is dropped", () => {
		const reusable = `${REUSABLE}  fourth:\n    runs-on: ubuntu-latest\n    if: \${{ inputs.count == 1 }}\n    steps:\n      - run: echo never\n\n  fifth:\n    runs-on: ubuntu-latest\n    steps:\n      - if: \${{ inputs.slug == 'plain value' }}\n        run: echo kept\n      - if: \${{ inputs.debug == false }}\n        run: echo dead\n`;
		const text = inlineWorkflow(CALLER, reusable, "build.yml");
		expect(text).not.toContain("fourth:");
		expect(text).not.toContain("echo never");
		expect(text).not.toContain("echo dead");
		expect(text).toContain(
			"  fifth:\n    if: ${{ github.event_name == 'push' }}\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo kept\n"
		);
		expect(text).not.toContain("'plain value' == 'plain value'");
	});

	it("puts no if on a job when the caller has none, and keeps a trailing newline", () => {
		const bare = inlineWorkflow(CALLER.replace(/ {4}if: [^\n]*\n/, ""), REUSABLE, "build.yml");
		expect(bare).not.toContain("github.event_name == 'push' }}\n    runs-on");
		expect(bare.endsWith("\n")).toBe(true);
		expect(bare.endsWith("\n\n")).toBe(false);
	});

	it("keeps the reusable's own top-level permissions and concurrency instead of the caller's", () => {
		const own = REUSABLE.replace(
			"\njobs:",
			"\npermissions:\n  contents: write\n\nconcurrency:\n  group: own\n\njobs:"
		);
		const merged = inlineWorkflow(CALLER, own, "build.yml");
		expect(merged).not.toContain("contents: read");
		expect(merged).not.toContain("group: build");
	});

	it("reads a double-quoted value with its escapes, and leaves an expression that never closes", () => {
		const caller = CALLER.replace("slug: plain value", 'slug: "say \\"hi\\""');
		const text = inlineWorkflow(caller, `${REUSABLE}# end \${{ inputs.slug\n`, "build.yml");
		expect(text).toContain("# end ${{ inputs.slug");
		expect(text).toContain("SLUG: ${{ 'say \"hi\"' }}");
	});

	it("takes a caller with a comment at the top and no with, and a reusable with no inputs", () => {
		const caller =
			"# a comment\nname: x\n\non:\n  push:\n\njobs:\n  x:\n    uses: a/b/.github/workflows/x.yml@v1\n";
		const reusable = "name: X\n\non:\n  workflow_call:\n\njobs:\n  only:\n    runs-on: ubuntu-latest\n";
		const text = inlineWorkflow(caller, reusable, "x.yml");
		expect(text).toContain("name: x\n\non:\n  push:\n");
		expect(text).toContain("jobs:\n  only:\n    runs-on: ubuntu-latest\n");
		expect(text).not.toContain("a comment");
	});

	it("rejects a caller with more than one job, an input the reusable lacks, and a reusable that calls another workflow", () => {
		expect(() =>
			inlineWorkflow(`${CALLER}\n  other:\n    uses: a/b/.github/workflows/c.yml@v1\n`, REUSABLE, "build.yml")
		).toThrow(/more than one job/);
		expect(() => inlineWorkflow("name: x\n\njobs:\n", REUSABLE, "build.yml")).toThrow(/more than one job/);
		expect(() => inlineWorkflow(CALLER.replace("slug: plain value", "nope: 1"), REUSABLE, "build.yml")).toThrow(
			/no input "nope"/
		);
		expect(() =>
			inlineWorkflow(CALLER, `${REUSABLE}\n  fourth:\n    uses: a/b/.github/workflows/c.yml@v1\n`, "build.yml")
		).toThrow(/cannot be inlined/);
		expect(() => inlineWorkflow(CALLER, `${REUSABLE}\n      - uses: ./.github/actions/x\n`, "build.yml")).toThrow(
			/cannot be inlined/
		);
	});

	it("fills an input used as the index of the secrets context, so the named secret is a fixed one in the inlined job", () => {
		const reusable =
			[
				"name: Deploy",
				"",
				"on: # yamllint disable-line rule:truthy",
				"  workflow_call:",
				"    inputs:",
				"      migrate-secret:",
				"        required: false",
				'        default: ""',
				"        type: string",
				"",
				"jobs:",
				"  deploy:",
				"    name: deploy",
				"    runs-on: ubuntu-latest",
				"    env:",
				"      HOLOCRON_MIGRATE_VALUE: ${{ secrets[inputs.migrate-secret] }}",
				"    steps:",
				"      - run: echo deploy",
			].join("\n") + "\n";
		const caller = (withLines: string[]) =>
			[
				"name: deploy-main",
				"",
				"on: # yamllint disable-line rule:truthy",
				"  push:",
				"    branches: [main]",
				"",
				"jobs:",
				"  deploy-main:",
				"    name: deploy-main",
				"    uses: theholocron/holocron/.github/workflows/deploy-app.yml@ci-v1",
				...(withLines.length ? ["    with:", ...withLines] : []),
				"    secrets: inherit",
			].join("\n") + "\n";
		const named = inlineWorkflow(caller(["      migrate-secret: DATABASE_URL"]), reusable, "deploy-app.yml");
		expect(named).toContain("HOLOCRON_MIGRATE_VALUE: ${{ secrets['DATABASE_URL'] }}");
		const unnamed = inlineWorkflow(caller([]), reusable, "deploy-app.yml");
		expect(unnamed).toContain("HOLOCRON_MIGRATE_VALUE: ${{ secrets[''] }}");
	});
});
