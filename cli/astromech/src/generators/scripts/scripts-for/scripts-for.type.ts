/** The facts about a repo that decide what its scripts call. */
export interface RepoShape {
	/**
	 * `true` for a workspace whose `turbo.json` is generated (holocron, the monorepo templates): its root scripts call
	 * `turbo run` directly, because the `holocron` bin may not exist yet on a fresh clone and turbo is an ordinary
	 * devDependency. `false` for a single package, whose scripts call `holocron run`.
	 */
	monorepo: boolean;
	/**
	 * `true` when the root is a workspace member too (`pnpm-workspace.yaml` lists `.`, or `sync` is about to add it, #692):
	 * turbo then runs the root's own script of a fanned-out task, so a root script that calls `turbo run <task>` calls
	 * itself (#3075). Such a task's root script is `holocron run <task> --`, which runs inside turbo what the task is.
	 */
	rootMember?: boolean;
}
