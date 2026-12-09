import type { TasksConfig } from "../../config/schema/index.js";
import { createHeader } from "../../utils/create-header/index.js";
import { circleciTasks } from "../circleci-tasks/index.js";
import type { CircleciConfigOptions } from "./circleci-config.type.js";

const { workflowHeader } = createHeader({
	source: "cli/astromech/src/generators/circleci-config/circleci-config.ts",
	tool: "holocron sync",
});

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

/**
 * The text of `.circleci/config.yml` for a manifest with `ci.circleci` set: one job per task, each running
 * `holocron run <task>`, the command the repo runs locally, so CircleCI needs no other definition of a task. With
 * `report` (the default) a job ends by posting its check context as a commit status, which is how the run meets the
 * ruleset's required checks. In `fallback` mode every workflow waits for the pipeline parameter `holocron_cutover`, so an
 * ordinary push runs nothing. Pure and deterministic: the same manifest gives the same bytes. Returns `undefined` when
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
	const report = settings.report !== false;
	const holocron = config.holocronScript ?? "pnpm exec holocron";
	const tasks = circleciTasks(config);

	const lines: string[] = [
		"version: 2.1",
		"",
		"parameters:",
		"  # Set to true by a pipeline started for a cutover (spec tech-circleci-ci-provider): `fallback` runs nothing else.",
		"  holocron_cutover:",
		"    type: boolean",
		"    default: false",
		"",
	];

	lines.push(
		"commands:",
		"  install:",
		"    steps:",
		"      - checkout",
		"      - run:",
		"          name: Install pnpm",
		`          command: npm install --global pnpm@${options.pnpmVersion ?? "latest"}`,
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
			...REPORT_COMMAND.map((line) => `            ${line}`)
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

	lines.push("workflows:", "  holocron:");
	if (mode === "fallback") lines.push("    when: << pipeline.parameters.holocron_cutover >>");
	lines.push("    jobs:");
	for (const job of tasks.length === 0 ? [{ job: "holocron-nothing-to-run" }] : tasks) {
		lines.push(`      - ${job.job}`);
	}
	lines.push("");

	return `${workflowHeader()}${lines.join("\n")}`;
}
