import { ConfigError } from "@theholocron/kyber/config";

import type { RepoView } from "../config/index.js";

/**
 * Check `repo.views` (spec `tech-issue-views`, #2733): each view needs a name and a filter (non-empty text), the names
 * are unique whatever the case, `visibility` is `private` or `public`, and `description`, `icon` and `color` are
 * non-empty text when given. GitHub does not document its icons and colours, so any text is accepted for them.
 *
 * @param views - `repo.views`, if the config has it.
 * @throws {ConfigError} Naming the path of the first problem found.
 */
export function validateRepoViews(views: Record<string, RepoView> | undefined): void {
	if (views === undefined) return;
	if (typeof views !== "object" || views === null || Array.isArray(views)) {
		throw new ConfigError("`repo.views` is a table of views by slug");
	}
	const names = new Map<string, string>();
	for (const [slug, view] of Object.entries(views)) {
		const at = `\`repo.views.${slug}\``;
		if (slug.trim() === "") throw new ConfigError("`repo.views` has a view with an empty slug");
		if (typeof view !== "object" || view === null) throw new ConfigError(`${at} must be an object`);
		if (typeof view.name !== "string" || view.name.trim() === "") throw new ConfigError(`${at} needs a \`name\``);
		if (typeof view.filter !== "string" || view.filter.trim() === "") {
			throw new ConfigError(`${at} needs a \`filter\`, the search text of the view`);
		}
		const lower = view.name.trim().toLowerCase();
		const first = names.get(lower);
		if (first !== undefined) {
			throw new ConfigError(
				`${at}: the name ${JSON.stringify(view.name)} duplicates \`repo.views.${first}\` (names ignore case)`
			);
		}
		names.set(lower, slug);
		for (const key of ["description", "icon", "color"] as const) {
			const value: unknown = view[key];
			if (value !== undefined && (typeof value !== "string" || value.trim() === "")) {
				throw new ConfigError(`${at}.${key} must be non-empty text when given`);
			}
		}
		const visibility: unknown = view.visibility;
		if (visibility !== undefined && visibility !== "private" && visibility !== "public") {
			throw new ConfigError(`${at}.visibility is ${JSON.stringify(visibility)}; use "private" or "public"`);
		}
	}
}
