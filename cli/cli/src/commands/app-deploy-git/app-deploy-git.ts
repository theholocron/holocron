import { style } from "@theholocron/kyber/ui";

import type { AppDeployReport } from "../app-deploy/app-deploy.type.js";
import type { RunAppDeployGitInput } from "./app-deploy-git.type.js";

/**
 * The git-source half of `holocron deploy <app>` (`deployment` option `source: "git"`): no build and no stage, because
 * the provider builds the commit from the repository the project is linked to. Each target triggers one deployment of
 * `ref` through `runDeploy` (a named target for a project that holds only what it is given, none for a preview), waits for
 * it to be ready and prints its URL. A failing target does not stop the next one, so the report names every failure.
 *
 * @param input - The ref, the targets and the seams.
 */
export async function runAppDeployGit(input: RunAppDeployGitInput): Promise<AppDeployReport> {
	const failures: string[] = [];
	let dryRuns = 0;
	// A preview made from a commit SHA carries the branch the app's `branchDomains` name, so those hosts serve it.
	const label = input.loaded.loader.get("deployment").branchDomains?.[0]?.gitBranch;
	for (const { target, instance } of input.instances) {
		const labelled = label !== undefined && !instance.production && input.previewKey === undefined;
		const report = await input.deploy({
			loaded: input.loaded.loaded,
			context: input.loaded.context,
			loader: input.loaded.loader,
			projectId: instance.project,
			branch: input.ref,
			...(labelled ? { gitBranch: label } : {}),
			...(instance.production ? { target: "production" as const } : {}),
			...(input.previewKey ? { previewKey: input.previewKey } : {}),
			print: input.print,
			...(input.logger ? { logger: input.logger } : {}),
		});
		if (report.status === "dry-run") dryRuns += 1;
		if (report.status === "fail") failures.push(`${target}: ${report.message ?? "the deployment failed"}`);
	}
	if (failures.length > 0) {
		const message = failures.join("; ");
		input.print(`  ${style.fail(`${input.appName}: ${message}`)}`);
		return { status: "fail", message };
	}
	const targets = input.instances.map(({ target }) => target).join(" + ");
	if (dryRuns === input.instances.length) {
		return { status: "dry-run", message: `would: deploy ${input.ref} of ${input.appName} to ${targets}` };
	}
	return { status: "ok", message: `${input.appName} deployed to ${targets} from ${input.ref}` };
}
