import { style } from "@theholocron/kyber/ui";

import type { AppDeployReport } from "../app-deploy/app-deploy.type.js";
import { checkDeployedDomains } from "../app-deploy-domains/index.js";
import { ensurePreviewApiEnv } from "../preview-api-env-ensure/index.js";
import { removePreviewApiEnv } from "../preview-api-env-remove/index.js";
import { ensurePreviewDomain } from "../preview-domain-ensure/index.js";
import type { RunAppDeployGitInput } from "./app-deploy-git.type.js";

/**
 * The git-source half of `holocron deploy <app>` (`deployment` option `source: "git"`): no build and no stage, because
 * the provider builds the commit from the repository the project is linked to. Each target triggers one deployment of
 * `ref` through `runDeploy` (a named target for a project that holds only what it is given, none for a preview), waits for
 * it to be ready and prints its URL. A failing target does not stop the next one, so the report names every failure.
 * A production deployment that is ready but whose custom `domain` was held back by a failed deployment check is a
 * failure too (`checkDeployedDomains()`, #3388); `noCache` builds without the provider's build cache.
 *
 * @param input - The ref, the targets and the seams.
 */
export async function runAppDeployGit(input: RunAppDeployGitInput): Promise<AppDeployReport> {
	const failures: string[] = [];
	let dryRuns = 0;
	// A preview made from a commit SHA carries the branch the app's `branchDomains` name, so those hosts serve it.
	const deployment = input.loaded.loader.get("deployment");
	const label = deployment.branchDomains?.[0]?.gitBranch;
	const perBranch = deployment.previewDomain !== undefined && input.previewBranch !== undefined;
	for (const { target, instance } of input.instances) {
		const own = perBranch && !instance.production;
		// A pull request's own address: the host is assigned to its branch before the deployment, so it serves it.
		if (own) {
			const domain = await ensurePreviewDomain({
				deployment,
				...(input.loaded.loader.has("dns") ? { dns: input.loaded.loader.get("dns") } : {}),
				project: instance.project,
				app: input.appName,
				branch: input.previewBranch!,
				dryRun: Boolean(input.loaded.context.dryRun),
			});
			input.print(
				`  ${domain.status === "fail" ? style.fail(domain.message) : domain.status === "skip" ? style.warn(domain.message) : style.dim(domain.message)}`
			);
			if (domain.status === "fail") failures.push(`${target}: preview domain: ${domain.message}`);
		}
		// A pull request's web or admin preview is built against the API preview of the same pull request when it has one:
		// the branch's variable is set before the build, and taken out again once the API label is gone (#3420).
		if (own && input.previewApi) {
			const { env: name, app } = input.previewApi;
			const common = {
				deployment,
				project: instance.project,
				name,
				branch: input.previewBranch!,
				dryRun: Boolean(input.loaded.context.dryRun),
			};
			const api = app ? await ensurePreviewApiEnv({ ...common, apiApp: app }) : await removePreviewApiEnv(common);
			input.print(
				`  ${api.status === "fail" ? style.fail(api.message) : api.status === "skip" ? style.warn(api.message) : style.dim(api.message)}`
			);
			if (api.status === "fail") failures.push(`${target}: preview API address: ${api.message}`);
		}
		const labelled = !own && label !== undefined && !instance.production && input.previewKey === undefined;
		const report = await input.deploy({
			loaded: input.loaded.loaded,
			context: input.loaded.context,
			loader: input.loaded.loader,
			projectId: instance.project,
			branch: input.ref,
			...(own ? { gitBranch: input.previewBranch } : {}),
			...(labelled ? { gitBranch: label } : {}),
			...(instance.production ? { target: "production" as const } : {}),
			...(input.previewKey ? { previewKey: input.previewKey } : {}),
			...(input.noCache ? { noCache: true } : {}),
			print: input.print,
			...(input.logger ? { logger: input.logger } : {}),
		});
		if (report.status === "dry-run") dryRuns += 1;
		if (report.status === "fail") failures.push(`${target}: ${report.message ?? "the deployment failed"}`);
		// A ready deployment is not a live one: a failed deployment check holds its custom domain back (#3388).
		if (report.status === "ok" && report.deployment) {
			const held = await checkDeployedDomains({
				deployment,
				target,
				domain: instance.domain,
				branch: labelled ? label : undefined,
				deploymentId: report.deployment.id,
				print: input.print,
				wait: input.domainWait,
			});
			for (const message of held) failures.push(`${target}: ${message}`);
		}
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
