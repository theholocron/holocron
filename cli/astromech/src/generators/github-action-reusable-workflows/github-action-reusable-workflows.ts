/**
 * The **reusable** GitHub Actions surface pushed to `theholocron/.github` by
 * `holocron sync github` — the `workflow_call` implementations and composite
 * actions that every repo's thin callers delegate to.
 *
 * `theholocron/.github` is a **pure sync target**: `.github/workflows/*`,
 * `.github/actions/*` and `workflow-templates/*` there are generated from the
 * `.yml` files in `ci/` (`@theholocron/ci`) and pushed verbatim (with a
 * "do not edit" header). Never hand-edit them in `.github`.
 *
 * Not to be confused with `WORKFLOW_TEMPLATES` in `github-action-thin-callers.ts` — those are
 * the *thin-caller bases* written into each consumer repo's `.github/workflows/`.
 */

import { ACTIONS, workflowFile, WORKFLOWS } from "@theholocron/ci";

import { WORKFLOW_TEMPLATES, workflowTriggers } from "../github-action-thin-callers/index.js";

/**
 * The workflows by task id (`test:unit`): a hosting repo writes one as `.github/workflows/<workflowFile(id)>`.
 */
export const REUSABLE_WORKFLOWS: Record<string, string> = WORKFLOWS;

/**
 * The reusables a repo that hosts them keeps in its own `.github/workflows`, by id: the ones that only run when
 * another workflow calls them. A reusable that is also started by an event or by hand (`tag`, `sync-dispatch`)
 * would become a live workflow of the hosting repo, and runs where it is dispatched, so
 * it stays out (spec `tech-workflows-in-holocron`, #1216).
 */
export function hostedReusableWorkflows(): Map<string, string> {
	return new Map(
		Object.entries(REUSABLE_WORKFLOWS).filter(([, text]) => {
			const triggers = workflowTriggers(text);
			return triggers.length === 1 && triggers[0] === "workflow_call";
		})
	);
}

/** The path in `theholocron/.github` of the reusable workflow `id`. */
function remotePath(id: string): string {
	return `.github/workflows/${workflowFile(id)}`;
}

/** Composite actions → `.github/actions/<name>/action.yml` (key includes `/action`). */
export const REUSABLE_ACTIONS: Record<string, string> = Object.fromEntries(
	Object.entries(ACTIONS).map(([name, text]) => [`${name}/action`, text])
);

/** GitHub starter-workflow metadata → `workflow-templates/<name>.properties.json`. */
export const WORKFLOW_TEMPLATE_PROPERTIES: Record<string, string> = {
	label: JSON.stringify(
		{
			name: "Bookkeeping",
			description: "Label and track issues and pull requests.",
			iconName: "octicon tag",
		},
		null,
		2
	),
};

const SOURCE = "cli/astromech/src/generators/github-action-reusable-workflows/github-action-reusable-workflows.ts";

/**
 * "AUTO-GENERATED — do not edit" header for the YAML pushed to
 * `theholocron/.github`. Matches `createHeader().workflowHeader({ forPrimary: true })`
 * field-for-field, minus any timestamp — a live `Synced:` line makes the content
 * hash change on every run and defeats `sync github`'s unchanged-file skip.
 */
function reusableHeader(): string {
	return [
		`# AUTO-GENERATED — do not edit in theholocron/.github directly.`,
		`# Source:  theholocron/holocron · ${SOURCE}`,
		`# Tool:    holocron sync github`,
		`# Changes: edit source in theholocron/holocron`,
		``,
	].join("\n");
}

/**
 * The complete file batch `holocron sync github` pushes to `theholocron/.github`:
 * path → content (the reusables that run where they live, the starters and their metadata). YAML gets the "do not edit" header; the starter-workflow
 * `.properties.json` files are left bare (native JSON, not a commented file).
 */
export function reusableTemplates(): Map<string, string> {
	const out = new Map<string, string>();
	const header = reusableHeader();

	// The hosted reusables and the composite actions live in holocron at `ci-v1`; `theholocron/.github` keeps only
	// the workflows that run where they live (`tag`, `sync-dispatch`), the starters and their metadata.
	const hosted = hostedReusableWorkflows();
	for (const [id, body] of Object.entries(REUSABLE_WORKFLOWS)) {
		if (!hosted.has(id)) out.set(remotePath(id), `${header}${body}`);
	}
	// The starter workflows are thin callers into holocron at `ci-v1`, named for the task id like every other caller.
	// (Starters pushed before the flip, under the old names, stay where they are; nothing here deletes them.)
	for (const [id, template] of Object.entries(WORKFLOW_TEMPLATES)) {
		// Native delivery is generated from a validated root app and trusted ref, never a standalone starter.
		if (id === "deploy-testflight") continue;
		const name = workflowFile(id).replace(/\.yml$/, "");
		out.set(`workflow-templates/${name}.yml`, `${header}${template}`);
		const props = WORKFLOW_TEMPLATE_PROPERTIES[name];
		if (props) out.set(`workflow-templates/${name}.properties.json`, props);
	}

	return out;
}
