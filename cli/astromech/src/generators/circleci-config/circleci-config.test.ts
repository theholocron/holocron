import { spawnSync } from "node:child_process";

import { describe, expect, it } from "vitest";

import { circleciConfig, SHADOW_VARIABLE } from "./circleci-config.js";

const tasks = ["typecheck", "lint:code", "format", "test:unit"];

describe("circleciConfig", () => {
	it("writes nothing when ci.circleci is not set", () => {
		expect(circleciConfig({ tasks })).toBeUndefined();
		expect(circleciConfig({ tasks, ci: { aggregate: "none" } })).toBeUndefined();
	});

	it("starts with the generated header and the CircleCI version", () => {
		const text = circleciConfig({ tasks, ci: { circleci: {} } }) as string;
		expect(text.startsWith("# AUTO-GENERATED")).toBe(true);
		expect(text).toContain("# Tool:    holocron sync");
		expect(text).toContain("\nversion: 2.1\n");
	});

	it("gates the workflow on the cutover parameter in fallback mode, the default", () => {
		const text = circleciConfig({ tasks, ci: { circleci: {} } }) as string;
		expect(text).toContain("parameters:\n");
		expect(text).toContain("  holocron_cutover:\n    type: boolean\n    default: false\n");
		expect(text).toContain("workflows:\n  holocron:\n    when: << pipeline.parameters.holocron_cutover >>\n");
	});

	it("does not gate the workflow in primary mode, and has no shadow switch", () => {
		const text = circleciConfig({ tasks, ci: { circleci: { mode: "primary" } } }) as string;
		expect(text).toContain("workflows:\n  holocron:\n    jobs:\n");
		expect(text).not.toContain("when:");
		expect(text).not.toContain("shadow");
	});

	it("installs pnpm with sudo when the image has it", () => {
		expect(circleciConfig({ tasks, ci: { circleci: {} } })).toContain(
			"if command -v sudo > /dev/null; then sudo npm install --global pnpm@latest; else npm install --global pnpm@latest; fi"
		);
	});

	it("has one job per task, in CI order, and lists each in the workflow", () => {
		const text = circleciConfig({ tasks, ci: { circleci: {} } }) as string;
		const jobs = [...text.matchAll(/^ {2}([a-z-]+):\n {4}docker:/gm)].map((m) => m[1]);
		expect(jobs).toEqual(["typecheck", "lint-code", "test-unit"]);
		expect(text).toContain("    jobs:\n      - typecheck\n      - lint-code\n      - test-unit\n");
	});

	it("runs each task with holocron run, and a hosted task in its host's job", () => {
		const text = circleciConfig({ tasks, ci: { circleci: {} } }) as string;
		expect(text).toContain("pnpm exec holocron run lint:code || code=$?");
		expect(text).toContain("pnpm exec holocron run format --check || code=$?");
		expect(text).toContain("pnpm exec holocron run test:unit || code=$?");
	});

	it("uses the manifest's holocron script", () => {
		const text = circleciConfig({
			tasks: ["typecheck"],
			holocronScript: "node cli/cli/dist/cli.mjs",
			ci: { circleci: { prepare: ["pnpm build"] } },
		}) as string;
		expect(text).toContain("node cli/cli/dist/cli.mjs run typecheck || code=$?");
		expect(text).toContain('command: "pnpm build"');
	});

	it("posts each task's required context as a commit status, and still exits with the task's code", () => {
		const text = circleciConfig({ tasks, ci: { circleci: {} } }) as string;
		expect(text).toContain('context: "lint:code / Run eslint, actionlint and prettier"');
		expect(text).toContain(
			"https://api.github.com/repos/$CIRCLE_PROJECT_USERNAME/$CIRCLE_PROJECT_REPONAME/statuses/$CIRCLE_SHA1"
		);
		expect(text).toContain("Bearer $HOLOCRON_STATUS_TOKEN");
		expect(text).toContain('exit "$code"');
	});

	it("leaves out the status step with report: false and stops a job on the first failure", () => {
		const text = circleciConfig({ tasks, ci: { circleci: { report: false } } }) as string;
		expect(text).not.toContain("report-status");
		expect(text).not.toContain("api.github.com");
		expect(text).toContain("set -e\n            pnpm exec holocron run typecheck\n");
	});

	it("takes the image, the resource class and the pnpm version from the settings", () => {
		const text = circleciConfig(
			{ tasks, ci: { circleci: { image: "cimg/node:26.1", resourceClass: "large" } } },
			{ pnpmVersion: "10.34.4" }
		) as string;
		expect(text).toContain("- image: cimg/node:26.1");
		expect(text).toContain("resource_class: large");
		expect(text).toContain("npm install --global pnpm@10.34.4");
		expect(circleciConfig({ tasks, ci: { circleci: {} } })).toContain("- image: cimg/node:lts");
	});

	it("is valid with no runnable task: one job that only checks out", () => {
		const text = circleciConfig({ tasks: ["scan:code"], ci: { circleci: {} } }) as string;
		expect(text).toContain("holocron-nothing-to-run:");
		expect(text).toContain("      - holocron-nothing-to-run\n");
	});

	it("gives the same bytes twice", () => {
		const input = { tasks, ci: { circleci: { mode: "primary" as const } } };
		expect(circleciConfig(input)).toBe(circleciConfig(input));
	});
});

/** The script of the `run` step named `name`, with CircleCI's `<< ... >>` filled in as CircleCI would. */
function script(text: string, name: string, cutover: boolean): string {
	const from = text
		.slice(text.indexOf(`name: ${name}\n          command: |\n`))
		.split("\n")
		.slice(2);
	const lines: string[] = [];
	for (const line of from) {
		if (!line.startsWith("            ")) break;
		lines.push(line.slice(12));
	}
	return lines
		.join("\n")
		.replaceAll("<< pipeline.parameters.holocron_cutover >>", String(cutover))
		.replaceAll("<< parameters.context >>", "typecheck / x");
}

/** Runs a step's script with `circleci-agent` and `curl` stubbed to say they were called. */
function shell(body: string, env: Record<string, string> = {}) {
	const stubs = "circleci-agent() { echo HALTED; }\ncurl() { echo POSTED; }\n";
	return spawnSync("bash", ["-c", stubs + body], { env: { PATH: process.env.PATH, ...env }, encoding: "utf8" });
}

describe("circleciConfig: side-by-side", () => {
	const manifest = ["typecheck", "lint:code", "test:unit", "build"];
	const make = (settings: object = {}) =>
		circleciConfig({
			tasks: manifest,
			ci: { circleci: { mode: "side-by-side", report: false, ...settings } },
		}) as string;

	it("writes a shadow workflow for ordinary pipelines and a cutover one for the parameter", () => {
		const text = make({ shadowTasks: ["typecheck", "build", "test:unit"] });
		expect(text.slice(text.indexOf("workflows:\n"))).toBe(
			[
				"workflows:",
				"  holocron-shadow:",
				"    when:",
				"      not: << pipeline.parameters.holocron_cutover >>",
				"    jobs:",
				"      - typecheck",
				"      - test-unit",
				"      - build",
				"  holocron:",
				"    when: << pipeline.parameters.holocron_cutover >>",
				"    jobs:",
				"      - typecheck",
				"      - lint-code",
				"      - test-unit",
				"      - build",
				"",
			].join("\n")
		);
	});

	it("shadows every task without shadowTasks, and writes no shadow workflow when they match nothing", () => {
		expect(make()).toMatch(/holocron-shadow:[\s\S]*- lint-code[\s\S]*\n {2}holocron:/);
		expect(make({ shadowTasks: ["release"] })).not.toContain("holocron-shadow");
		expect(make({ shadowTasks: ["no-such-task"] })).not.toContain("holocron-shadow");
	});

	it("reads the switch before the checkout and the install in every job", () => {
		const jobs = make().slice(make().indexOf("jobs:\n"));
		const steps = [...jobs.matchAll(/ {4}steps:\n {6}- (\S+)\n {6}- (\S+)/g)].map((m) => [m[1], m[2]]);
		expect(steps).toEqual(Array.from({ length: 4 }, () => ["shadow-switch", "install"]));
	});

	it.each([
		["halts when the variable is not set", false, {}, true],
		["halts when it is not on", false, { [SHADOW_VARIABLE]: "off" }, true],
		["goes on when it is on", false, { [SHADOW_VARIABLE]: "on" }, false],
		["never stops a cutover", true, {}, false],
	])("the switch %s", (_name, cutover, env, halted) => {
		const result = shell(script(make(), "Shadow switch", cutover), env);
		expect(result.status).toBe(0);
		expect(result.stdout.includes("HALTED")).toBe(halted);
	});

	it("posts no status from a shadow run with report off, and does from a cutover", () => {
		const shadow = shell(script(make(), "Post the check status", false));
		expect(shadow.stdout).not.toContain("POSTED");
		// No exit-code file, so the step fails, as it does when the task's step never ran.
		expect(shadow.status).toBe(1);
		expect(shell(script(make(), "Post the check status", true)).stdout).toContain("POSTED");
	});

	it("posts from a shadow run too with report on", () => {
		expect(shell(script(make({ report: true }), "Post the check status", false)).stdout).toContain("POSTED");
	});
});
