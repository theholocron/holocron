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
	/**
	 * The project slug as Project Settings > Overview shows it, which wins over `vcs`, `owner` and `repo`. A GitHub App
	 * project's is `circleci/<org-id>/<project-id>`. Default: `project.slug` of `.circleci/info.yml`, else
	 * `HOLOCRON_CIRCLECI_PROJECT` (`CIRCLECI_PROJECT`).
	 */
	projectSlug?: string;
}

/** Works out the project from the plugin options, or `undefined` when they do not name one. */
export function resolveTarget(options: CircleciTargetOptions): CircleciTarget | undefined {
	if (options.projectSlug) {
		const [vcs, owner, repo, ...rest] = options.projectSlug.split("/");
		if (!vcs || !owner || !repo || rest.length > 0) {
			throw new Error(
				`the CircleCI project slug must have three parts, such as circleci/<org-id>/<project-id>, got ${options.projectSlug}`
			);
		}
		return { vcs, owner, repo };
	}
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

/** The project's slug, or an error that says what to set when the plugin was given no repository. */
export function requireSlug(target: CircleciTarget | undefined): string {
	if (!target) {
		throw new Error(
			"the CircleCI plugin does not know which project to use: set `repo` (owner/name) in its options, or `org` and a repo name"
		);
	}
	return projectSlug(target);
}
