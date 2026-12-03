import type { RepoView } from "../../config/index.js";

/**
 * The settings to fill in when saving a view by hand, as one line: icon, colour, visibility and description, each only
 * when the declaration states it (spec `tech-issue-views`, #2733).
 *
 * @param view - The declared view.
 * @returns For example `icon alert, color red, private, "Let's unblock these"`; empty when none is stated.
 */
export function viewSettings(view: RepoView): string {
	const parts: string[] = [];
	if (view.icon) parts.push(`icon ${view.icon}`);
	if (view.color) parts.push(`color ${view.color}`);
	if (view.visibility) parts.push(view.visibility);
	if (view.description) parts.push(JSON.stringify(view.description));
	return parts.join(", ");
}
