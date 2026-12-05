import { blobSha } from "../blob-sha/index.js";
import type { PlanTemplateSyncInput, TemplateSyncPlan } from "./plan-template-sync.type.js";

/**
 * Compares a template folder with its repo's tree by path, mode and git blob sha (computed here, so no file is read
 * from the repo) and lists only what differs: files to create, to replace (other content or other mode) and to remove.
 */
export function planTemplateSync(input: PlanTemplateSyncInput): TemplateSyncPlan {
	const remote = new Map(input.remote.map((e) => [e.path, e]));
	const plan: TemplateSyncPlan = { changes: [], create: [], update: [], remove: [], modes: [] };
	for (const file of input.files) {
		const have = remote.get(file.path);
		if (have && have.mode === file.mode && have.sha === blobSha(file.content)) continue;
		plan.changes.push({ path: file.path, mode: file.mode, content: file.content });
		(have ? plan.update : plan.create).push(file.path);
		if (have?.mode !== file.mode && (have || file.mode !== "100644")) {
			plan.modes.push({ path: file.path, ...(have ? { from: have.mode } : {}), to: file.mode });
		}
	}
	const kept = new Set(input.files.map((f) => f.path));
	plan.remove = [...remote.keys()].filter((p) => !kept.has(p)).sort();
	for (const path of plan.remove) plan.changes.push({ path, remove: true });
	return plan;
}
