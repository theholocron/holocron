import { ConfigError } from "@theholocron/kyber/config";

import type { NotificationsConfig } from "../config/index.js";

/**
 * Check `notifications.workflow` (a boolean) and `notifications.workflows` (workflow names with no space or control
 * character), which decide the generated notifications workflow (#1579). The block itself is checked by
 * `validateCommandLog()`, which runs first.
 *
 * @param notifications - The config's top-level `notifications` block, if it has one.
 * @throws {ConfigError} Naming the key and what it accepts.
 */
export function validateNotificationsWorkflow(notifications: NotificationsConfig | undefined): void {
	const workflow: unknown = notifications?.workflow;
	if (workflow !== undefined && typeof workflow !== "boolean") {
		throw new ConfigError(`\`notifications.workflow\` must be true or false, got ${JSON.stringify(workflow)}`);
	}
	const workflows: unknown = notifications?.workflows;
	if (workflows === undefined) return;
	if (!Array.isArray(workflows)) {
		throw new ConfigError(
			`\`notifications.workflows\` must be a list of workflow names, got ${JSON.stringify(workflows)}`
		);
	}
	if ((workflows as unknown[]).length === 0) {
		throw new ConfigError(
			"`notifications.workflows` is empty: list at least one workflow, or set `notifications.workflow` to false"
		);
	}
	for (const name of workflows as unknown[]) {
		// eslint-disable-next-line no-control-regex -- a control character in a name is what this rejects
		if (typeof name !== "string" || name === "" || /[\s\u0000-\u001f]/.test(name)) {
			throw new ConfigError(
				`\`notifications.workflows\` holds ${JSON.stringify(name)}: each entry must be a workflow name with no space`
			);
		}
	}
}
