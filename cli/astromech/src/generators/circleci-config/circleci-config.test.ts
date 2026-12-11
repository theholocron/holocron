import { spawnSync } from "node:child_process";

import { describe, expect, it } from "vitest";

import { BACKUP_VARIABLE } from "../circleci-setup/index.js";
import { circleciConfig } from "./circleci-config.js";

const tasks = ["typecheck", "lint:code", "format", "test:unit"];

/** The text of `.circleci/config.yml`, for a manifest that has one. */
const text = (...input: Parameters<typeof circleciConfig>) => circleciConfig(...input)?.config as string;

describe("circleciConfig", () => {
	it("writes nothing when ci.circleci is not set", () => {
		expect(circleciConfig({ tasks })).toBeUndefined();
		expect(circleciConfig({ tasks, ci: { aggregate: "none" } })).toBeUndefined();
	});

	it("starts with the generated header and the CircleCI version", () => {
		const yaml = text({ tasks, ci: { circleci: {} } });
		expect(yaml.startsWith("# AUTO-GENERATED")).toBe(true);
		expect(yaml).toContain("# Tool:    holocron sync");
		expect(yaml).toContain("\nversion: 2.1\n");
	});

	it("gates the workflow on the cutover parameter in fallback mode, the default", () => {
		const yaml = text({ tasks, ci: { circleci: {} } });
		expect(yaml).toContain("parameters:\n");
		expect(yaml).toContain("  holocron_cutover:\n    type: boolean\n    default: false\n");
		expect(yaml).toContain("workflows:\n  holocron:\n    when: << pipeline.parameters.holocron_cutover >>\n");
	});

	it("does not gate the workflow in primary mode, and has one static file", () => {
		const yaml = text({ tasks, ci: { circleci: { mode: "primary" } } });
		expect(yaml).toContain("workflows:\n  holocron:\n    jobs:\n");
		expect(yaml).not.toContain("when:");
		expect(yaml).not.toContain("setup: true");
		expect(circleciConfig({ tasks, ci: { circleci: {} } })?.continuation).toBeUndefined();
	});

	it("installs pnpm with sudo when the image has it", () => {
		expect(text({ tasks, ci: { circleci: {} } })).toContain(
			"if command -v sudo > /dev/null; then sudo npm install --global pnpm@latest; else npm install --global pnpm@latest; fi"
		);
	});

	it("has one job per task, in CI order, and lists each in the workflow", () => {
		const yaml = text({ tasks, ci: { circleci: {} } });
		const jobs = [...yaml.matchAll(/^ {2}([a-z-]+):\n {4}docker:/gm)].map((m) => m[1]);
		expect(jobs).toEqual(["typecheck", "lint-code", "test-unit"]);
		expect(yaml).toContain("    jobs:\n      - typecheck\n      - lint-code\n      - test-unit\n");
	});

	it("runs each task with holocron run, and a hosted task in its host's job", () => {
		const yaml = text({ tasks, ci: { circleci: {} } });
		expect(yaml).toContain("pnpm exec holocron run lint:code || code=$?");
		expect(yaml).toContain("pnpm exec holocron run format --check || code=$?");
		expect(yaml).toContain("pnpm exec holocron run test:unit || code=$?");
	});

	it("uses the manifest's holocron script", () => {
		const yaml = text({
			tasks: ["typecheck"],
			holocronScript: "node cli/cli/dist/cli.mjs",
			ci: { circleci: { prepare: ["pnpm build"] } },
		});
		expect(yaml).toContain("node cli/cli/dist/cli.mjs run typecheck || code=$?");
		expect(yaml).toContain('command: "pnpm build"');
	});

	it("posts each task's required context as a commit status, and still exits with the task's code", () => {
		const yaml = text({ tasks, ci: { circleci: {} } });
		expect(yaml).toContain('context: "lint:code / Run eslint, actionlint and prettier"');
		expect(yaml).toContain("https://api.github.com/repos/$repo/statuses/$CIRCLE_SHA1");
		expect(yaml).toContain("Bearer $HOLOCRON_STATUS_TOKEN");
		expect(yaml).toContain('exit "$code"');
	});

	it("leaves out the status step with report: false and stops a job on the first failure", () => {
		const yaml = text({ tasks, ci: { circleci: { report: false } } });
		expect(yaml).not.toContain("report-status");
		expect(yaml).not.toContain("api.github.com");
		expect(yaml).toContain("set -e\n            pnpm exec holocron run typecheck\n");
	});

	it("takes the image, the resource class and the pnpm version from the settings", () => {
		const yaml = text(
			{ tasks, ci: { circleci: { image: "cimg/node:26.1", resourceClass: "large" } } },
			{ pnpmVersion: "10.34.4" }
		);
		expect(yaml).toContain("- image: cimg/node:26.1");
		expect(yaml).toContain("resource_class: large");
		expect(yaml).toContain("npm install --global pnpm@10.34.4");
		expect(text({ tasks, ci: { circleci: {} } })).toContain("- image: cimg/node:lts");
	});

	it("is valid with no runnable task: one job that only checks out", () => {
		const yaml = text({ tasks: ["scan:code"], ci: { circleci: {} } });
		expect(yaml).toContain("holocron-nothing-to-run:");
		expect(yaml).toContain("      - holocron-nothing-to-run\n");
	});

	it("gives the same bytes twice", () => {
		const input = { tasks, ci: { circleci: { mode: "primary" as const } } };
		expect(circleciConfig(input)).toEqual(circleciConfig(input));
	});
});

/** The script of the `run` step named `name`, with CircleCI's `<< ... >>` filled in as CircleCI would. */
function script(yaml: string, name: string, values: Record<string, string> = {}): string {
	const from = yaml
		.slice(yaml.indexOf(`name: ${name}\n          command: |\n`))
		.split("\n")
		.slice(2);
	const lines: string[] = [];
	for (const line of from) {
		if (!line.startsWith("            ")) break;
		lines.push(line.slice(12));
	}
	return Object.entries(values).reduce(
		(body, [key, value]) => body.replaceAll(`<< ${key} >>`, value),
		lines.join("\n")
	);
}

/**
 * Runs a step's script with `jq`, `curl` and `git` stubbed. `curl` writes what it was given where `-o` says (else to
 * standard output) and answers `HTTP` as the status; `git` answers `ORIGIN` as the checkout's remote.
 */
function shell(body: string, env: Record<string, string> = {}) {
	const stubs = [
		'jq() { echo "JQ $*"; }',
		"curl() {",
		'  out=/dev/stdout; args="$*"',
		'  while [ $# -gt 0 ]; do [ "$1" = "-o" ] && out="$2"; shift; done',
		'  if [ "$out" = /dev/stdout ]; then echo "POSTED $args"; else { cat; echo "POSTED $args"; } > "$out"; printf "%s" "${HTTP:-200}"; fi',
		"}",
		'git() { echo "$ORIGIN"; }',
		"",
	].join("\n");
	return spawnSync("bash", ["-eo", "pipefail", "-c", stubs + body], {
		env: { PATH: process.env.PATH, ...env },
		encoding: "utf8",
	});
}

describe("circleciConfig: side-by-side", () => {
	const manifest = ["typecheck", "lint:code", "test:unit", "build"];
	const make = (settings: object = {}) =>
		circleciConfig({
			tasks: manifest,
			ci: { circleci: { mode: "side-by-side", ...settings } },
		}) as { config: string; continuation: string };

	it("writes a setup config with one deciding job that needs no orb and no install", () => {
		const { config } = make();
		expect(config.startsWith("# AUTO-GENERATED")).toBe(true);
		expect(config).toContain("\nsetup: true\n");
		expect(config).toContain("  holocron_cutover:\n    type: boolean\n    default: false\n");
		expect(config).toContain("workflows:\n  holocron-decide:\n    jobs:\n      - decide\n");
		expect(config).not.toContain("orbs:");
		expect(config).not.toContain("pnpm");
	});

	it("continues with one workflow per state, each with a job named for it", () => {
		const { continuation } = make({ backupTasks: ["typecheck", "build", "test:unit"] });
		expect(continuation.slice(continuation.indexOf("workflows:\n"))).toBe(
			[
				"workflows:",
				"  holocron-not-running:",
				"    when:",
				"      equal: [not_running, << pipeline.parameters.holocron_state >>]",
				"    jobs:",
				"      - circleci-state:",
				"          name: CircleCI is not running",
				"  holocron-backup:",
				"    when:",
				"      equal: [backup, << pipeline.parameters.holocron_state >>]",
				"    jobs:",
				"      - circleci-state:",
				"          name: CircleCI is running as backup",
				"      - typecheck",
				"      - test-unit",
				"      - build",
				"  holocron:",
				"    when:",
				"      equal: [primary, << pipeline.parameters.holocron_state >>]",
				"    jobs:",
				"      - circleci-state:",
				"          name: CircleCI is running as primary",
				"      - typecheck",
				"      - lint-code",
				"      - test-unit",
				"      - build",
				"",
			].join("\n")
		);
	});

	// CircleCI hands the trigger's parameters to the continued config, which refuses one it does not declare.
	it("declares the trigger's parameter in the continuation, and the state the setup job passes", () => {
		const { continuation } = make();
		expect(continuation).toContain("  holocron_cutover:\n    type: boolean\n    default: false\n");
		expect(continuation).toContain(
			"  holocron_state:\n    type: enum\n    enum: [not_running, backup, primary]\n    default: not_running\n"
		);
	});

	it("backs up every task without backupTasks, and only names the state when they match nothing", () => {
		const backup = (settings?: object) =>
			make(settings).continuation.split("  holocron-backup:\n")[1]?.split("  holocron:\n")[0];
		expect(backup()).toContain("- lint-code");
		expect(backup({ backupTasks: ["no-such-task"] })).toMatch(/name: CircleCI is running as backup\n$/);
	});

	it.each([
		["not running when the variable is not set", "false", {}, "not_running"],
		["not running when it is not on", "false", { [BACKUP_VARIABLE]: "off" }, "not_running"],
		["a backup when it is on", "false", { [BACKUP_VARIABLE]: "on" }, "backup"],
		["primary for a cutover", "true", {}, "primary"],
		["primary for a cutover with the backup on", "true", { [BACKUP_VARIABLE]: "on" }, "primary"],
	])("decides: %s", (_name, cutover, env, state) => {
		const body = script(make().config, "Decide what CircleCI runs", {
			"pipeline.parameters.holocron_cutover": cutover,
		});
		const result = shell(body, { ...env, CIRCLE_CONTINUATION_KEY: "k" });
		expect(result.status).toBe(0);
		expect(result.stdout).toContain(`CircleCI state: ${state}\n`);
		expect(result.stdout).toContain(`JQ -n --arg state ${state} --rawfile config .circleci/continue.yml`);
		expect(result.stdout).toContain("parameters: {holocron_state: $state}}");
		expect(result.stdout).toContain("https://circleci.com/api/v2/pipeline/continue");
	});

	it("fails, and shows CircleCI's answer, when the pipeline is not continued", () => {
		const body = script(make().config, "Decide what CircleCI runs", {
			"pipeline.parameters.holocron_cutover": "true",
		});
		const result = shell(body, { CIRCLE_CONTINUATION_KEY: "k", HTTP: "400" });
		expect(result.status).toBe(1);
		expect(result.stdout).toContain("POSTED");
	});

	it.each([
		"https://github.com/theholocron/holocron.git",
		"git@github.com:theholocron/holocron.git",
		"https://github.com/theholocron/holocron",
	])("posts to the repository of the checkout's remote (%s)", (origin) => {
		const body = script(make().continuation, "Post the check status", {
			"pipeline.parameters.holocron_state": "primary",
			"parameters.context": "typecheck / x",
		});
		expect(shell(body, { ORIGIN: origin, CIRCLE_SHA1: "abc" }).stdout).toContain(
			"https://api.github.com/repos/theholocron/holocron/statuses/abc "
		);
	});

	it("fails, and says which setting, without a continuation key", () => {
		const result = shell(script(make().config, "Decide what CircleCI runs"));
		expect(result.status).toBe(1);
		expect(result.stdout).toContain("Enable dynamic config using setup workflows");
		expect(result.stdout).not.toContain("POSTED");
	});

	it.each([true, false])("posts a status only as primary, whatever report says (%s)", (report) => {
		const { continuation } = make({ report });
		const post = (state: string) =>
			shell(
				script(continuation, "Post the check status", {
					"pipeline.parameters.holocron_state": state,
					"parameters.context": "typecheck / x",
				})
			);
		const backup = post("backup");
		expect(backup.stdout).not.toContain("POSTED");
		// No exit-code file, so the step fails, as it does when the task's step never ran.
		expect(backup.status).toBe(1);
		expect(post("primary").stdout).toContain("POSTED");
	});

	it("gives the same bytes twice", () => {
		expect(make()).toEqual(make());
	});
});
