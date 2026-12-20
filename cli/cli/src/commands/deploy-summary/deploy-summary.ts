import { style } from "@theholocron/kyber/ui";

import type { SummarizeDeployInput } from "./deploy-summary.type.js";

/** How each outcome reads in the summary: the marker that goes with it and its words. */
const OUTCOMES = {
	ok: { mark: style.success, label: "deployed" },
	fail: { mark: style.fail, label: "failed" },
	"dry-run": { mark: style.step, label: "would deploy (dry run)" },
	nothing: { mark: style.skip, label: "nothing to deploy" },
	"not-reached": { mark: style.warn, label: "not reached" },
};

/**
 * The end-of-run summary of `holocron deploy <app>...` (#3388): one line for each app (deployed, failed, not reached),
 * and, when some apps are on the new commit and others are not, one plain line saying the environment is now on mixed
 * releases and which apps are on which. A failing app does not stop the others from being deployed, so a run that
 * exits 1 can leave `api` and `admin` on the new release and `web` on the old one, and the summary says so.
 *
 * @param input - Every app the run named with its outcome, and the environments it deployed to.
 */
export function summarizeDeploy(input: SummarizeDeployInput): string[] {
	const lines = [style.header("Summary")];
	for (const { app, status } of input.results) {
		const outcome = OUTCOMES[status ?? "not-reached"];
		lines.push(`  ${outcome.mark(`${app}: ${outcome.label}`)}`);
	}
	const onNew = input.results.filter(({ status }) => status === "ok").map(({ app }) => app);
	const notOnNew = input.results
		.filter(({ status }) => status === "fail" || status === undefined)
		.map(({ app }) => app);
	if (onNew.length > 0 && notOnNew.length > 0) {
		lines.push(
			style.warn(
				`${input.targets.join(" + ")} is now on mixed releases. On the new commit: ${onNew.join(", ")}. Not on it: ${notOnNew.join(", ")}.`
			)
		);
	}
	return lines;
}
