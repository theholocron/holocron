import template from "./notifications.yml";
import type { NotificationsWorkflowInput } from "./notifications-workflow.type.js";

/** Where the workflow that posts failed runs and deploys lives, on the default branch. */
export const NOTIFICATIONS_WORKFLOW_PATH = ".github/workflows/platform.notifications.yml";

/** The workflow's own name, which it never watches, so a failure here cannot loop. */
export const NOTIFICATIONS_WORKFLOW_NAME = "Notifications";

/** The runs that are never watched: this workflow, and repo sync, which posts its own result. */
export const UNWATCHED_WORKFLOWS: readonly string[] = [NOTIFICATIONS_WORKFLOW_NAME, "sync-repo"];

const PLACEHOLDER = "      - __WORKFLOWS__";
/** A name YAML reads as the same text without quotes (a task id: letters, digits, `.`, `_`, `-`, and a `:` between parts). */
const PLAIN_NAME = /^[A-Za-z0-9_.-]+(:[A-Za-z0-9_.-]+)*$/;

/**
 * The text of `platform.notifications.yml` (#1579): the workflow that tells Discord about a failed run on the default
 * branch and about a deploy, with the runs it watches filled in. Each name is one `workflows:` entry, quoted only when it
 * is not a plain task id.
 *
 * @returns `undefined` when no workflow is left to watch, because `workflow_run` needs at least one.
 */
export function renderNotificationsWorkflow(input: NotificationsWorkflowInput): string | undefined {
	const names = [...new Set(input.workflows)].filter((name) => !UNWATCHED_WORKFLOWS.includes(name));
	if (names.length === 0) return undefined;
	return template.replace(
		PLACEHOLDER,
		names.map((name) => `      - ${PLAIN_NAME.test(name) ? name : JSON.stringify(name)}`).join("\n")
	);
}
