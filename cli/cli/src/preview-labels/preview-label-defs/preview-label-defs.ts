import { isTask } from "@theholocron/astromech";

import type { LabelDef } from "../../plugin/index.js";

/** The colour of every preview label. */
export const PREVIEW_LABEL_COLOR = "fbca04";

/** GitHub refuses a label description longer than this. */
const MAX_DESCRIPTION = 100;

/** The part of a task entry this reads: its registry name and its `with:` inputs. */
interface PreviewTaskEntry {
	name: string;
	with?: Record<string, unknown>;
}

/**
 * The labels `holocron setup` makes for the pull request previews a repo declares (#3423): the `label` input of every
 * `deploy-preview` task. The reusable workflow deploys only a pull request that carries the label, but nothing made it, so
 * a caller that named a new one got `'<label>' not found` the first time it was used. One label can serve several tasks
 * (one preview per app); its description lists their `app` inputs, cut to GitHub's 100 characters. A task with no `label`
 * input previews every pull request and needs none.
 */
export function previewLabelDefs(tasks: ReadonlyArray<string | PreviewTaskEntry> | undefined): LabelDef[] {
	const appsByLabel = new Map<string, string[]>();
	for (const entry of tasks ?? []) {
		if (typeof entry === "string" || !isTask(entry.name, "deploy-preview")) continue;
		const label = entry.with?.["label"];
		if (typeof label !== "string" || label.trim() === "") continue;
		const apps = appsByLabel.get(label) ?? [];
		const app = entry.with?.["app"];
		if (typeof app === "string" && app !== "" && !apps.includes(app)) apps.push(app);
		appsByLabel.set(label, apps);
	}
	return [...appsByLabel].map(([name, apps]) => {
		const text = `Deploys a preview of the pull request${apps.length > 0 ? `: ${apps.join(", ")}` : ""}`;
		const description = text.length > MAX_DESCRIPTION ? `${text.slice(0, MAX_DESCRIPTION - 1)}…` : text;
		return { name, color: PREVIEW_LABEL_COLOR, description };
	});
}
