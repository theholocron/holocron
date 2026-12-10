/** The CircleCI project variable that turns the backup run of a `side-by-side` config on, when it is `on`. */
export const BACKUP_VARIABLE = "HOLOCRON_CIRCLECI_BACKUP";

/** The config a `side-by-side` setup job continues the pipeline with, from the repository root. */
export const CIRCLECI_CONTINUATION_PATH = ".circleci/continue.yml";

/**
 * The shell of the deciding job. The cutover is looked at first, so a cutover never depends on the backup switch.
 * `env.CIRCLE_CONTINUATION_KEY` keeps the key out of the process list. Only `holocron_state` is passed on: CircleCI
 * refuses to continue a pipeline that is passed a parameter the trigger already set (`holocron_cutover`).
 */
const DECIDE_COMMAND = [
	`if [ -z "\${CIRCLE_CONTINUATION_KEY:-}" ]; then`,
	`  echo "No continuation key: turn on 'Enable dynamic config using setup workflows' in Project Settings, Advanced."`,
	`  exit 1`,
	`fi`,
	`if [ "<< pipeline.parameters.holocron_cutover >>" = "true" ]; then`,
	`  state=primary`,
	`elif [ "\${${BACKUP_VARIABLE}:-}" = "on" ]; then`,
	`  state=backup`,
	`else`,
	`  state=not_running`,
	`  echo "The backup run is off. Turn it on with: holocron update ci --backup on"`,
	`fi`,
	`echo "CircleCI state: $state"`,
	// The status is checked by hand: the image's curl has no `--fail-with-body`, and `-f` would hide CircleCI's reason.
	`status=$(jq -n --arg state "$state" --rawfile config ${CIRCLECI_CONTINUATION_PATH} \\`,
	`  '{"continuation-key": env.CIRCLE_CONTINUATION_KEY, configuration: $config, parameters: {holocron_state: $state}}' |`,
	`  curl -sS --retry 3 -o /tmp/holocron-continue -w '%{http_code}' -X POST -H "Content-Type: application/json" \\`,
	`  --data-binary @- https://circleci.com/api/v2/pipeline/continue)`,
	`cat /tmp/holocron-continue`,
	`echo`,
	`[ "$status" = "200" ]`,
];

/**
 * The text of a `side-by-side` repo's `.circleci/config.yml`, below its header: a CircleCI setup configuration
 * (`setup: true`) with one small job that decides what the pipeline is for and continues it with
 * {@link CIRCLECI_CONTINUATION_PATH}. It needs no orb, no install and nothing from GitHub Actions: `cimg/base` has `curl`
 * and `jq`. Dynamic configuration: https://circleci.com/docs/guides/orchestrate/dynamic-config/
 */
export function circleciSetup(): string {
	return [
		"version: 2.1",
		"",
		"# Dynamic configuration: the one job below decides what CircleCI runs and continues the pipeline with",
		`# ${CIRCLECI_CONTINUATION_PATH}.`,
		"setup: true",
		"",
		"parameters:",
		"  # Set to true by a pipeline started for a cutover (spec tech-circleci-ci-provider).",
		"  holocron_cutover:",
		"    type: boolean",
		"    default: false",
		"",
		"jobs:",
		"  decide:",
		"    docker:",
		"      - image: cimg/base:stable",
		"    resource_class: small",
		"    steps:",
		"      - checkout",
		"      - run:",
		"          name: Decide what CircleCI runs",
		"          command: |",
		...DECIDE_COMMAND.map((line) => `            ${line}`),
		"",
		"workflows:",
		"  holocron-decide:",
		"    jobs:",
		"      - decide",
		"",
	].join("\n");
}
