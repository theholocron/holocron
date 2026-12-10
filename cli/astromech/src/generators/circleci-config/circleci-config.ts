import type { TasksConfig } from "../../config/schema/index.js";
import { createHeader } from "../../utils/create-header/index.js";
import { resolveTaskName } from "../../vocabulary/index.js";
import { circleciTasks } from "../circleci-tasks/index.js";
import type { CircleciConfigOptions } from "./circleci-config.type.js";

const { workflowHeader } = createHeader({
	source: "cli/astromech/src/generators/circleci-config/circleci-config.ts",
	tool: "holocron sync",
});

/** The CircleCI project variable that turns the shadow runs of a `side-by-side` config on, when it is `on`. */
export const SHADOW_VARIABLE = "HOLOCRON_SHADOW";

/** Whether a pipeline was started for a cutover, as the shell reads it once CircleCI has filled it in. */
const IS_CUTOVER = `[ "<< pipeline.parameters.holocron_cutover >>" = "true" ]`;

/**
 * The first step of every job of a `side-by-side` config, before the checkout: a cutover run goes on, and any other run
 * is a shadow run, which goes on only when the project variable is `on` and otherwise ends here, so nothing is checked
 * out, installed or run.
 */
const SWITCH_COMMAND = [
	`if ${IS_CUTOVER} || [ "$${SHADOW_VARIABLE}" = "on" ]; then`,
	`  exit 0`,
	`fi`,
	`echo "Shadow runs are off. Turn them on with: holocron update ci --shadow on"`,
	`circleci-agent step halt`,
];

/** The shell step that posts the exit code of the task as a commit status named for the required check. */
const REPORT_COMMAND = [
	`code=$(cat /tmp/holocron-exit 2>/dev/null || echo 1)`,
	`state=success`,
	`[ "$code" = "0" ] || state=failure`,
	`curl -fsS -X POST \\`,
	`  -H "Authorization: Bearer $HOLOCRON_STATUS_TOKEN" \\`,
	`  -H "Accept: application/vnd.github+json" \\`,
	`  "https://api.github.com/repos/$CIRCLE_PROJECT_USERNAME/$CIRCLE_PROJECT_REPONAME/statuses/$CIRCLE_SHA1" \\`,
	`  -d "{\\"state\\":\\"$state\\",\\"context\\":\\"<< parameters.context >>\\",\\"target_url\\":\\"$CIRCLE_BUILD_URL\\",\\"description\\":\\"Run on CircleCI\\"}" \\`,
	`  || echo "could not post the status for << parameters.context >>"`,
	`exit "$code"`,
];

/** The status step's script; with `shadowReports` off it ends before the call unless the run is a cutover. */
function reportCommand(shadowReports: boolean): string[] {
	if (shadowReports) return REPORT_COMMAND;
	const [readCode = "", ...rest] = REPORT_COMMAND;
	return [readCode, `${IS_CUTOVER} || exit "$code"`, ...rest];
}

/**
 * The text of `.circleci/config.yml` for a manifest with `ci.circleci` set: one job per task, each running
 * `holocron run <task>`, the command the repo runs locally, so CircleCI needs no other definition of a task. With
 * `report` (the default) a job ends by posting its check context as a commit status, which is how the run meets the
 * ruleset's required checks. In `fallback` mode every workflow waits for the pipeline parameter `holocron_cutover`, so an
 * ordinary push runs nothing.
 *
 * `side-by-side` writes two workflows over the same jobs. `holocron-shadow` runs on an ordinary pipeline, and each of its
 * jobs halts in its first step unless {@link SHADOW_VARIABLE} is `on`; with `report: false` it posts no status.
 * `holocron` runs on a cutover pipeline only, ignores the switch and always posts the statuses, so the same file serves
 * both. Pure and deterministic: the same manifest gives the same bytes. Returns `undefined` when
 * `ci.circleci` is not set. Spec `tech-circleci-ci-provider` (SPEC-0122).
 */
export function circleciConfig(
	config: Pick<TasksConfig, "tasks" | "ci" | "holocronScript">,
	options: CircleciConfigOptions = {}
): string | undefined {
	const settings = config.ci?.circleci;
	if (settings === undefined) return undefined;
	const mode = settings.mode ?? "fallback";
	const image = settings.image ?? "cimg/node:lts";
	const resourceClass = settings.resourceClass ?? "medium";
	const shadowed = mode === "side-by-side";
	// A cutover has to post the statuses whatever the shadow runs do, so a side-by-side config always has the step.
	const report = shadowed || settings.report !== false;
	const shadowReports = settings.report !== false;
	const holocron = config.holocronScript ?? "pnpm exec holocron";
	const tasks = circleciTasks(config);
	const pnpm = options.pnpmVersion ?? "latest";

	const lines: string[] = [
		"version: 2.1",
		"",
		"parameters:",
		mode === "side-by-side"
			? "  # Set to true by a pipeline started for a cutover (spec tech-circleci-ci-provider): it picks the workflow."
			: "  # Set to true by a pipeline started for a cutover (spec tech-circleci-ci-provider): `fallback` runs nothing else.",
		"  holocron_cutover:",
		"    type: boolean",
		"    default: false",
		"",
	];

	lines.push("commands:");
	if (shadowed) {
		lines.push(
			"  shadow-switch:",
			"    steps:",
			"      - run:",
			"          name: Shadow switch",
			"          command: |",
			...SWITCH_COMMAND.map((line) => `            ${line}`)
		);
	}
	lines.push(
		"  install:",
		"    steps:",
		"      - checkout",
		"      - run:",
		"          name: Install pnpm",
		// CircleCI's own Node images need `sudo` for a global install; an image that runs as root has none.
		`          command: if command -v sudo > /dev/null; then sudo npm install --global pnpm@${pnpm}; else npm install --global pnpm@${pnpm}; fi`,
		"      - run:",
		"          name: Install dependencies",
		"          command: pnpm install --frozen-lockfile",
		...(settings.prepare ?? []).flatMap((command, index) => [
			"      - run:",
			`          name: Prepare ${index + 1}`,
			`          command: ${JSON.stringify(command)}`,
		])
	);
	if (report) {
		lines.push(
			"  report-status:",
			"    parameters:",
			"      context:",
			"        type: string",
			"    steps:",
			"      - run:",
			"          name: Post the check status",
			"          command: |",
			...reportCommand(shadowReports).map((line) => `            ${line}`)
		);
	}
	lines.push("");

	lines.push("jobs:");
	if (tasks.length === 0) {
		lines.push(
			"  holocron-nothing-to-run:",
			"    docker:",
			`      - image: ${image}`,
			"    steps:",
			"      - checkout"
		);
	}
	for (const task of tasks) {
		const commands = task.runs.map((run) => `${holocron} run ${run}`);
		lines.push(
			`  ${task.job}:`,
			"    docker:",
			`      - image: ${image}`,
			`    resource_class: ${resourceClass}`,
			"    steps:",
			...(shadowed ? ["      - shadow-switch"] : []),
			"      - install"
		);
		if (report) {
			lines.push(
				"      - run:",
				`          name: Run ${task.id}`,
				"          command: |",
				"            set +e",
				"            code=0",
				...commands.map((command) => `            ${command} || code=$?`),
				`            echo "$code" > /tmp/holocron-exit`,
				"            exit 0",
				"      - report-status:",
				`          context: ${JSON.stringify(task.context)}`
			);
		} else {
			lines.push(
				"      - run:",
				`          name: Run ${task.id}`,
				"          command: |",
				"            set -e",
				...commands.map((command) => `            ${command}`)
			);
		}
	}
	lines.push("");

	const all = tasks.length === 0 ? [{ job: "holocron-nothing-to-run" }] : tasks;
	const wanted = settings.shadowTasks?.map((name) => resolveTaskName(name) ?? name);
	const shadow = wanted === undefined ? all : tasks.filter((task) => wanted.includes(task.id));
	const workflow = (name: string, when: string[], jobs: { job: string }[]) =>
		lines.push(`  ${name}:`, ...when, "    jobs:", ...jobs.map((job) => `      - ${job.job}`));

	lines.push("workflows:");
	// A workflow with no job is not valid, so a shadow list that matches nothing writes no shadow workflow.
	if (shadowed && shadow.length > 0) {
		workflow("holocron-shadow", ["    when:", "      not: << pipeline.parameters.holocron_cutover >>"], shadow);
	}
	workflow("holocron", mode === "primary" ? [] : ["    when: << pipeline.parameters.holocron_cutover >>"], all);
	lines.push("");

	return `${workflowHeader()}${lines.join("\n")}`;
}
