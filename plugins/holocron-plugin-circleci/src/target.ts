/** The project the plugin asks CircleCI about. */
export interface CircleciTarget {
	/** The version control prefix of CircleCI's project slug: `gh` for a GitHub OAuth project. */
	vcs: string;
	/** The owner (user or organization) on that service. */
	owner: string;
	/** The repository name. */
	repo: string;
}

/** The options that say which project to ask about. */
export interface CircleciTargetOptions {
	/** The slug prefix. Default `gh`, the only one `POST /project/{slug}/pipeline` documents for GitHub. */
	vcs?: string;
	/** The owner. Default: the owner of `repo` when it is `owner/name`, else the active `org`. */
	owner?: string;
	/** The repository: `owner/name`, or a bare name. The CLI passes the repo it is operating on. */
	repo?: string;
	/** The active org, which the CLI passes to every plugin. */
	org?: string;
}

/** Works out the project from the plugin options, or `undefined` when they do not name one. */
export function resolveTarget(options: CircleciTargetOptions): CircleciTarget | undefined {
	const [first, second] = (options.repo ?? "").split("/");
	const name = second === undefined ? first : second;
	const owner = options.owner ?? (second === undefined ? undefined : first) ?? options.org;
	if (!owner || !name) return undefined;
	return { vcs: options.vcs ?? "gh", owner, repo: name };
}

/** CircleCI's project slug, `gh/<owner>/<repo>`: the path segment every project call takes. */
export function projectSlug(target: CircleciTarget): string {
	return `${target.vcs}/${target.owner}/${target.repo}`;
}
