import { TASKS } from "../../registry/index.js";
import { resolveTaskName } from "../resolve-task-name/index.js";

/**
 * The key a manifest name has in the workflow tables (`WORKFLOW_TEMPLATES`, `WORKFLOW_CHECK_CONTEXTS`): the flat id of
 * the workflow that carries it. A flat id is its own key (`deploy:preview` is `deploy-preview`); a task with no workflow
 * of its own maps to the workflow that runs its check (`format` is `lint:code`, see `TaskDef.host`); an unknown name is
 * its own key.
 */
export function workflowKey(name: string): string {
	const id = resolveTaskName(name) ?? name;
	return TASKS[id]?.host ?? id;
}
