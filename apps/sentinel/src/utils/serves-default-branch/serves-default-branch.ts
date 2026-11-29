/**
 * Whether this instance handles a delivery, by the default branch of the repository it is about
 * (`SENTINEL_DEFAULT_BRANCHES`, spec `tech-sentinel-preview-instance`). A Sentinel instance is installed on every
 * repository, so an instance that is not meant to see a repository has to say so itself: the preview instance serves the
 * repositories whose default branch is `alpha` (its checks read `alpha`'s registry) and production the ones on `main`, so a
 * repository is judged by exactly one of them and a new one is routed by its default branch, with no list of names to keep.
 *
 * Unset or blank, every repository is served (production's behavior before the setting). A delivery with no repository
 * (an organization event, such as role sync) or whose payload does not say the default branch is always served.
 *
 * @param branches - The setting: default branch names, comma separated.
 * @param raw - The delivery's payload; none is served like one with no repository.
 * @returns `serves`, and the repository's default branch when the payload carried one.
 */
export function servesDefaultBranch(
	branches: string | undefined,
	raw: Record<string, unknown> | undefined
): { serves: boolean; defaultBranch?: string } {
	const wanted = (branches ?? "")
		.split(",")
		.map((name) => name.trim())
		.filter(Boolean);
	const repository = raw?.repository;
	const defaultBranch =
		typeof repository === "object" && repository !== null
			? (repository as { default_branch?: unknown }).default_branch
			: undefined;
	if (typeof defaultBranch !== "string") return { serves: true };
	return { serves: wanted.length === 0 || wanted.includes(defaultBranch), defaultBranch };
}
