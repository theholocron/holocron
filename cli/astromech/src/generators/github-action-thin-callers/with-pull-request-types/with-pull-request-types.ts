/** The default pull request types plus `ready_for_review`, which is how a draft pull request is taken out of draft. */
const READY_TYPES = "    types: [opened, synchronize, reopened, ready_for_review]\n";

/**
 * Whether a task's caller must run again when a draft pull request is marked ready. Only a task whose work depends
 * on the draft state needs it (a job that skips drafts, or records to a vendor only for a ready pull request); for
 * every other caller the run on the draft already tested the commit, and a second one is the same rows again.
 *
 * - `test:visual` skips a draft in its reusable, so it always runs on `ready_for_review`.
 * - `test:unit` records its Cypress user-flow run to Cypress Cloud only for a ready pull request, so it runs on
 *   `ready_for_review` only when the task's `with:` turns `run-user-flow` on.
 */
export function runsWhenReady(name: string, withOverrides?: Record<string, unknown>): boolean {
	if (name === "test:visual") return true;
	return name === "test:unit" && withOverrides?.["run-user-flow"] === true;
}

/**
 * Put `ready_for_review` in or out of a caller's `pull_request` types to match `runsWhenReady()`. A caller with no
 * `types:` line keeps GitHub's defaults (`opened`, `synchronize`, `reopened`).
 */
export function withPullRequestTypes(yaml: string, name: string, withOverrides?: Record<string, unknown>): string {
	const ready = runsWhenReady(name, withOverrides);
	const withTypes = /(\n {2}pull_request:\n) {4}types: \[opened, synchronize, reopened, ready_for_review\]\n/;
	const bare = /(\n {2}pull_request:\n)(?! {4}types)/;
	if (ready) return bare.test(yaml) && name === "test:unit" ? yaml.replace(bare, `$1${READY_TYPES}`) : yaml;
	return yaml.replace(withTypes, "$1");
}
