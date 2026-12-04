/** What {@link planTemplateSync} takes. */
export interface PlanTemplateSyncInput {
	/** The folder's files as `path -> text`. */
	files: Record<string, string>;
	/** Every file path the template repo's default branch holds. */
	remotePaths: string[];
	/** Reads one file of the template repo; `null` when it is not there. */
	read: (path: string) => Promise<{ content: string; version: string } | null>;
}

/** The difference between a template folder and its repo: the writes that make the repo equal to the folder. */
export interface TemplateSyncPlan {
	/** Files the repo lacks. */
	create: string[];
	/** Files whose text differs, with the version to replace. */
	update: Array<{ path: string; version: string }>;
	/** Files the repo has and the folder no longer does. */
	remove: string[];
}
