import type { InstanceOutcome } from "../run-new-instance/run-new-instance.type.js";

/**
 * What `runAppSync()` and `runAppDeploy()` reported, as a seam's outcome: only `fail` fails. An app with nothing to
 * sync or deploy (`nothing`) and a run that wrote nothing (`dry-run`) are ok, and the message says which, so the row is
 * honest about a step that did no work.
 */
export function appRunOutcome(report: {
	status: "ok" | "fail" | "dry-run" | "nothing";
	message: string;
}): InstanceOutcome {
	if (report.status === "fail") return { status: "fail", message: report.message };
	if (report.status === "nothing") return { status: "ok", message: `skipped, nothing to do: ${report.message}` };
	if (report.status === "dry-run") return { status: "ok", message: `dry run, nothing written: ${report.message}` };
	return { status: "ok", message: report.message };
}
