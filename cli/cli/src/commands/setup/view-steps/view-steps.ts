import type { RepoView } from "../../../config/index.js";
import { viewLink, viewSettings } from "../../../issue-views/index.js";
import type { SetupStepResult } from "../run-step/index.js";

/**
 * One informational step per declared saved view (`repo.views`, spec `tech-issue-views`, #2733). GitHub has no API to
 * make a view, so `setup` writes nothing: each step says the view's name, the settings to fill in and the link that
 * opens the search, so saving it is one click and a paste. The status is `skip`, never `fail`, whatever the state of
 * the view, because nothing can be checked.
 *
 * @param views - `repo.views`, if the config has it.
 * @param repo - The repository's owner and name; without it the filter is printed instead of a link.
 * @returns The steps, in declaration order.
 */
export function viewSteps(
	views: Record<string, RepoView> | undefined,
	repo: { owner: string; name: string } | undefined
): SetupStepResult[] {
	return Object.values(views ?? {}).map((view) => {
		const settings = viewSettings(view);
		const where = repo ? viewLink(repo.owner, repo.name, view.filter) : `filter: ${view.filter}`;
		return {
			capability: "source",
			step: `issue view ${view.name}`,
			status: "skip",
			message: `GitHub has no API for saved views; save it by hand${settings ? ` (${settings})` : ""}: ${where}`,
		};
	});
}
