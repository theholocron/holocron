/** One task the generated CircleCI config runs. */
export interface CircleciTask {
	/** The registry id (`lint:code`). */
	id: string;
	/** The CircleCI job name: the id with its colon a hyphen (`lint-code`). */
	job: string;
	/** The check context the job posts as a commit status (`lint:code / Run eslint, actionlint and prettier`). */
	context: string;
	/**
	 * What the job runs, as `holocron run` arguments, in order: the task itself, then the tasks that have no workflow of
	 * their own and are a step of this one (`format` is a step of `lint:code`), each with `--check` where it writes by
	 * default.
	 */
	runs: string[];
}
