import type { PlanTemplateSyncInput, TemplateSyncPlan } from "./plan-template-sync.type.js";

/** Compares a template folder with its repo and lists only what differs: files to create, to replace and to remove. */
export async function planTemplateSync(input: PlanTemplateSyncInput): Promise<TemplateSyncPlan> {
	const remote = new Set(input.remotePaths);
	const paths = Object.keys(input.files).sort();
	const plan: TemplateSyncPlan = { create: [], update: [], remove: [] };
	for (const path of paths) {
		if (!remote.has(path)) {
			plan.create.push(path);
			continue;
		}
		const file = await input.read(path);
		if (!file) plan.create.push(path);
		else if (file.content !== input.files[path]) plan.update.push({ path, version: file.version });
	}
	plan.remove = [...remote].filter((p) => !(p in input.files)).sort();
	return plan;
}
