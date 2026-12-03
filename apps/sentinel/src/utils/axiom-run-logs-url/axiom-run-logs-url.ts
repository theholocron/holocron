/**
 * The link to the log lines of one GitHub Actions run in Axiom: a query on the dataset for `github_run_id`, the field
 * the CLI's logger binds in CI. The format (`https://app.axiom.co/<org>/query?initForm=`, the form
 * `sentinelAxiomLogUrl()` uses) is not verified against the live Axiom UI.
 *
 * @param input - The Axiom organization slug, the dataset and the run's id.
 * @returns The link, or `undefined` when the org or the dataset is not set: never a guess.
 */
export function axiomRunLogsUrl(input: { org?: string; dataset?: string; runId: string }): string | undefined {
	const { org, dataset, runId } = input;
	if (!org || !dataset) return undefined;
	const apl = `['${dataset.replaceAll("'", "\\'")}'] | where github_run_id == ${JSON.stringify(runId)}`;
	return `https://app.axiom.co/${org}/query?initForm=${encodeURIComponent(JSON.stringify({ apl }))}`;
}
