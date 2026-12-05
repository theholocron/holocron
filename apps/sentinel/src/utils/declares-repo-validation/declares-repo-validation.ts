/**
 * The task names under which a repo's config asks for the repo-validation checks (`Validate ADRs and specs`, `Validate
 * docs`): either leaf by its flat id. Both checks are posted together.
 */
const REPO_VALIDATION_TASKS: readonly string[] = ["validate:specs", "validate:docs"];

/** Whether any of the config's task names asks for the repo-validation checks; both are posted together. */
export function declaresRepoValidation(taskNames: readonly string[]): boolean {
	return taskNames.some((name) => REPO_VALIDATION_TASKS.includes(name));
}
