import type { TasksConfig } from "../../config/schema/index.js";
import { createHeader } from "../../utils/create-header/index.js";
import { resolveTaskName } from "../../vocabulary/index.js";
import { circleciSetup } from "../circleci-setup/index.js";
import { circleciTasks } from "../circleci-tasks/index.js";
import type { CircleciConfigOptions, CircleciFiles } from "./circleci-config.type.js";

const { workflowHeader } = createHeader({
	source: "cli/astromech/src/generators/circleci-config/circleci-config.ts",
	tool: "holocron sync",
});

/** The same question in a `side-by-side` continuation, where the setup job says what the pipeline is for. */
const IS_PRIMARY = `[ "<< pipeline.parameters.holocron_state >>" = "primary" ]`;

/** The three states of a `side-by-side` pipeline: its `holocron_state`, its workflow, and the job that names it. */
const STATES = [
	{ state: "not_running", workflow: "holocron-not-running", job: "CircleCI is not running" },
	{ state: "backup", workflow: "holocron-backup", job: "CircleCI is running as backup" },
	{ state: "primary", workflow: "holocron", job: "CircleCI is running as primary" },
] as const;

/** The shell step that posts the exit code of the task as a commit status named for the required check. */
const REPORT_COMMAND = [
	`code=$(cat /tmp/holocron-exit 2>/dev/null || echo 1)`,
	`state=success`,
	`[ "$code" = "0" ] || state=failure`,
	// From the checkout, not `CIRCLE_PROJECT_USERNAME`: a GitHub App project has CircleCI's organization name there.
	`repo=$(git config --get remote.origin.url | sed -E 's#^.*github\\.com[:/]##; s#\\.git$##')`,
	`curl -fsS -X POST \\`,
	`  -H "Authorization: Bearer $HOLOCRON_STATUS_TOKEN" \\`,
	`  -H "Accept: application/vnd.github+json" \\`,
	`  "https://api.github.com/repos/$repo/statuses/$CIRCLE_SHA1" \\`,
	`  -d "{\\"state\\":\\"$state\\",\\"context\\":\\"<< parameters.context >>\\",\\"target_url\\":\\"$CIRCLE_BUILD_URL\\",\\"description\\":\\"Run on CircleCI\\"}" \\`,
	`  || echo "could not post the status for << parameters.context >>"`,
	`exit "$code"`,
];

/** The status step's script; a `side-by-side` one ends before the call unless CircleCI is running as primary. */
function reportCommand(sideBySide: boolean): string[] {
	if (!sideBySide) return REPORT_COMMAND;
	const [readCode = "", ...rest] = REPORT_COMMAND;
	return [readCode, `${IS_PRIMARY} || exit "$code"`, ...rest];
}

/**
 * The CircleCI files of a manifest with `ci.circleci` set: one job per task, each running `holocron run <task>`, the
 * command the repo runs locally, so CircleCI needs no other definition of a task. With `report` (the default) a job ends
 * by posting its check context as a commit status, which is how the run meets the ruleset's required checks. In
 * `fallback` mode every workflow waits for the pipeline parameter `holocron_cutover`, so an ordinary push runs nothing.
 *
 * `side-by-side` writes two files. `config` is a setup configuration ({@link circleciSetup}) that decides what the
 * pipeline is for, and `continuation` is what it continues with: one workflow per state, each with a job named for the
 * state. Off (the default) runs that job alone; the backup run (the project variable `HOLOCRON_CIRCLECI_BACKUP` is `on`) runs `backupTasks` and
 * posts no status; a cutover runs `tasks` and always posts them, whatever `report` says. Pure and deterministic: the
 * same manifest gives the same bytes. Returns `undefined` when `ci.circleci` is not set. Spec
 * `tech-circleci-ci-provider` (SPEC-0122).
 */
export function circleciConfig(
	config: Pick<TasksConfig, "tasks" | "ci" | "holocronScript">,
	options: CircleciConfigOptions = {}
): CircleciFiles | undefined {
	const settings = config.ci?.circleci;
	if (settings === undefined) return undefined;
	const mode = settings.mode ?? "fallback";
	const image = settings.image ?? "cimg/node:lts";
	const resourceClass = settings.resourceClass ?? "medium";
	const sideBySide = mode === "side-by-side";
	// A cutover has to post the statuses whatever `report` says, so a side-by-side config always has the step.
	const report = sideBySide || settings.report !== false;
	const holocron = config.holocronScript ?? "pnpm exec holocron";
	const tasks = circleciTasks(config);
	const pnpm = options.pnpmVersion ?? "latest";

	const lines: string[] = [
		"version: 2.1",
		"",
		"parameters:",
		...(sideBySide
			? [
					"  # Not read here. CircleCI hands a trigger's parameters to the continued config, which has to declare them.",
				]
			: [
					"  # Set to true by a pipeline started for a cutover (spec tech-circleci-ci-provider): `fallback` runs nothing else.",
				]),
		"  holocron_cutover:",
		"    type: boolean",
		"    default: false",
		...(sideBySide
			? [
					"  # What the pipeline is for, set by the setup job of config.yml.",
					"  holocron_state:",
					"    type: enum",
					`    enum: [${STATES.map((s) => s.state).join(", ")}]`,
					"    default: not_running",
				]
			: []),
		"",
	];

	lines.push("commands:");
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
			...reportCommand(sideBySide).map((line) => `            ${line}`)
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

	const all = tasks.length === 0 ? [{ job: "holocron-nothing-to-run" }] : tasks;
	const workflow = (name: string, when: string[], jobs: string[]) =>
		lines.push(`  ${name}:`, ...when, "    jobs:", ...jobs);
	const entries = (jobs: { job: string }[]) => jobs.map((job) => `      - ${job.job}`);

	if (!sideBySide) {
		lines.push("workflows:");
		workflow(
			"holocron",
			mode === "primary" ? [] : ["    when: << pipeline.parameters.holocron_cutover >>"],
			entries(all)
		);
		lines.push("");
		return { config: `${workflowHeader()}${lines.join("\n")}` };
	}

	const wanted = settings.backupTasks?.map((name) => resolveTaskName(name) ?? name);
	const backup = wanted === undefined ? all : tasks.filter((task) => wanted.includes(task.id));
	const jobsOf = { not_running: [], backup, primary: all };
	lines.push(
		"  # Does nothing but carry the state in its name.",
		"  circleci-state:",
		"    docker:",
		"      - image: cimg/base:stable",
		"    resource_class: small",
		"    steps:",
		"      - run:",
		"          name: Say what CircleCI is doing",
		`          command: echo "$CIRCLE_JOB"`,
		"",
		"workflows:"
	);
	for (const { state, workflow: name, job } of STATES) {
		workflow(
			name,
			["    when:", `      equal: [${state}, << pipeline.parameters.holocron_state >>]`],
			["      - circleci-state:", `          name: ${job}`, ...entries(jobsOf[state])]
		);
	}
	lines.push("");

	return {
		config: `${workflowHeader()}${circleciSetup()}`,
		continuation: `${workflowHeader()}${lines.join("\n")}`,
	};
}
