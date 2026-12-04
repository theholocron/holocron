/** What decides the text of the notifications workflow: the runs it watches. */
export interface NotificationsWorkflowInput {
	/** The workflows to watch, by their `name:` (a task id). Already de-duplicated and without this workflow. */
	workflows: readonly string[];
}
