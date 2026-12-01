import type { RepoView } from "../../config/index.js";
import { viewLink, viewSettings } from "../../issue-views/index.js";
import { ProviderApiError } from "../../plugin/index.js";
import type { RepoCheck } from "./doctor-repo.type.js";

/**
 * One row per declared saved view (`repo.views`, spec `tech-issue-views`, #2733). GitHub has no API to read a saved
 * view, so the row cannot say whether it exists: it carries the link that opens the search, the number of issues the
 * filter matches today, the settings to fill in and a note saying so, with the link last. The only failure is a filter the search refuses (HTTP 422), which a person
 * would otherwise find out after saving it.
 *
 * @param views - `repo.views`, if the config has it.
 * @returns The checks, in declaration order; none when no view is declared.
 */
export function viewChecks(views: Record<string, RepoView> | undefined): RepoCheck[] {
	return Object.entries(views ?? {}).map(([slug, view]) => ({
		id: `repo-views:${slug}`,
		title: `view ${view.name} filter works`,
		needs: "countIssues",
		async run(source) {
			const { owner, name } = await source.getRepo();
			const link = viewLink(owner, name, view.filter);
			const settings = viewSettings(view);
			try {
				const count = await source.countIssues!(view.filter);
				return {
					problems: [],
					checked: 1,
					info: [
						`${count} issue${count === 1 ? "" : "s"} match today`,
						...(settings ? [`save it with: ${settings}`] : []),
						"GitHub has no API for saved views, so whether this one is saved is not checked",
						// Last, so no separator follows it: a `;` after the link is read as part of the URL.
						link,
					],
				};
			} catch (err) {
				if (err instanceof ProviderApiError && err.status === 422) {
					return {
						problems: [
							`GitHub's search refuses the filter ${JSON.stringify(view.filter)} (422): ${String(err.details)}`,
						],
						checked: 1,
						info: [link],
					};
				}
				throw err;
			}
		},
	}));
}
