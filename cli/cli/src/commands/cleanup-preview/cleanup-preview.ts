import { checkbox } from "@inquirer/prompts";
import { style } from "@theholocron/kyber/ui";
import { errorMessage } from "@theholocron/misc-utils";

import { getLogger } from "../../observability/logger/index.js";
import { assertPluginsResolvable, type DeploymentRecord, PluginLoader, type PullRequest } from "../../plugin/index.js";
import { removePreviewApiEnv } from "../preview-api-env-remove/index.js";
import { removePreviewDomain } from "../preview-domain-remove/index.js";
import type { CleanupPreviewReport, RunCleanupPreviewInput } from "./cleanup-preview.type.js";

function prStateLabel(pr: PullRequest): string {
	if (pr.merged) return style.success("merged");
	if (pr.state === "closed") return style.dim("closed (not merged)");
	return style.warn("open");
}

export async function runCleanupPreview(input: RunCleanupPreviewInput): Promise<CleanupPreviewReport> {
	const print = input.print ?? ((line: string) => console.log(line));
	const logger = input.logger ?? getLogger();
	// c8 ignore next -- real PluginLoader construction is integration-level; unit tests always supply loader
	const loader = input.loader ?? new PluginLoader(input.loaded.resolved, input.context);
	await loader.load();
	assertPluginsResolvable(loader, "deploy cleanup-preview");
	logger.info({ pr: input.prNumber, project: input.project }, "cleanup-preview: start");

	// ── 1. Look up the PR ───────────────────────────────────────────────
	let pr: PullRequest;
	if (input.closed) {
		// The caller (the workflow that runs when a pull request closes) says it is closed, so no lookup is needed: the
		// config at --cwd (an app's, such as Sentinel's) often has no `source` provider, and the lookup only reads the state.
		pr = {
			number: input.prNumber,
			title: "(not looked up: --closed)",
			state: "closed",
			merged: false,
			branch: "n/a",
			url: "n/a",
		};
	} else {
		if (!loader.has("source")) {
			throw new Error(
				`source capability is not configured, so PR #${input.prNumber} cannot be looked up (project ${input.project}): add a source provider to holocron.config.json, or pass --closed when the pull request is known to be closed`
			);
		}
		const source = loader.get("source");
		if (!source.getPullRequest) {
			throw new Error(`${source.providerName} source provider does not support getPullRequest`);
		}
		try {
			pr = await source.getPullRequest(input.prNumber, input.repo);
		} catch (err) {
			const message = errorMessage(err);
			throw new Error(`Failed to fetch PR #${input.prNumber}: ${message}`, { cause: err });
		}
	}

	// Derive the branch alias from the repo name and PR number. It is the one the preview workflows use for Cloudflare
	// (--branch ${{ github.event.repository.name }}-pr-${{ github.event.pull_request.number }}) and the one a Vercel file
	// deploy tags its preview with (HOLOCRON_PREVIEW_KEY, deploy-preview.yml).
	const repoName = (input.repo ?? input.loaded.resolved.repo?.name ?? "").split("/").pop()!;
	const branch = `${repoName}-pr-${pr.number}`;

	print("");
	print(`${style.header(`PR #${pr.number}`)} — ${pr.title}`);
	print(`  Status : ${prStateLabel(pr)}  |  Branch : ${style.dim(pr.branch)}`);
	print(`  URL    : ${style.dim(pr.url)}`);
	print(`  Alias  : ${style.dim(branch)}`);
	print("");

	// ── 2. List deployments ─────────────────────────────────────────────
	if (!loader.has("deployment")) {
		throw new Error("deployment capability is not configured — add a deployment provider to holocron.config.json");
	}
	const deploy = loader.get("deployment");
	if (!deploy.listPreviewDeployments || !deploy.deletePreviewDeployments) {
		throw new Error(`${deploy.providerName} deployment provider does not support preview cleanup`);
	}

	// The pull request's own preview address goes with its previews, once the pull request is closed.
	const tearDownDomain = async (): Promise<CleanupPreviewReport["domain"]> => {
		if (pr.state === "open" || deploy.previewDomain === undefined) return undefined;
		const headBranch = input.headBranch ?? (pr.branch === "n/a" ? undefined : pr.branch);
		const app = input.app ?? "";
		if (!headBranch || (deploy.previewDomain.includes("<app>") && !app)) {
			const why = !headBranch ? "no head branch (HOLOCRON_PREVIEW_BRANCH)" : "no --app";
			const message = `preview domain not removed: ${why} was given`;
			print(style.warn(message));
			return { status: "skip", message };
		}
		const dns = loader.has("dns") ? loader.get("dns") : undefined;
		const report = await removePreviewDomain({
			deployment: deploy,
			...(dns ? { dns } : {}),
			project: input.project,
			app,
			branch: headBranch,
			dryRun: Boolean(input.context.dryRun),
		});
		print(
			report.status === "fail"
				? style.fail(report.message)
				: report.status === "skip"
					? style.warn(report.message)
					: style.dim(report.message)
		);
		return report;
	};

	// The address of the pull request's own API preview, which its web or admin preview was built against (#3420), goes
	// with the previews once the pull request is closed. Only the variable scoped to this branch is removed.
	const tearDownApiEnv = async (): Promise<CleanupPreviewReport["apiEnv"]> => {
		if (pr.state === "open" || !input.apiEnv) return undefined;
		const headBranch = input.headBranch ?? (pr.branch === "n/a" ? undefined : pr.branch);
		if (!headBranch) {
			const message = `${input.apiEnv} not removed: no head branch (HOLOCRON_PREVIEW_BRANCH) was given`;
			print(style.warn(message));
			return { status: "skip", message };
		}
		const report = await removePreviewApiEnv({
			deployment: deploy,
			project: input.project,
			name: input.apiEnv,
			branch: headBranch,
			dryRun: Boolean(input.context.dryRun),
		});
		print(
			report.status === "fail"
				? style.fail(report.message)
				: report.status === "skip"
					? style.warn(report.message)
					: style.dim(report.message)
		);
		return report;
	};

	let deployments: DeploymentRecord[];
	try {
		deployments = await deploy.listPreviewDeployments(input.project, branch);
	} catch (err) {
		const message = errorMessage(err);
		throw new Error(`Failed to list deployments: ${message}`, { cause: err });
	}

	if (deployments.length === 0) {
		print(style.dim(`No deployments found for branch ${branch}.`));
		const domain = await tearDownDomain();
		const apiEnv = await tearDownApiEnv();
		logger.info({ pr: pr.number, branch, found: 0, deleted: 0, status: "none" }, "cleanup-preview: done");
		const failed = [domain, apiEnv].find((report) => report?.status === "fail");
		const extra = { ...(domain ? { domain } : {}), ...(apiEnv ? { apiEnv } : {}) };
		if (failed) return { pr, branch, found: 0, deleted: 0, status: "fail", message: failed.message, ...extra };
		return { pr, branch, found: 0, deleted: 0, status: "none", ...extra };
	}

	print(`Found ${deployments.length} deployment${deployments.length === 1 ? "" : "s"} for ${style.dim(branch)}:`);
	print("");

	if (input.yes && pr.state === "open") {
		const message = `PR #${pr.number} is still open: --yes only deletes the previews of a closed pull request.`;
		print(style.fail(message));
		logger.warn({ pr: pr.number, branch, status: "fail" }, "cleanup-preview: refused, PR is open");
		return { pr, branch, found: deployments.length, deleted: 0, status: "fail", message };
	}

	if (pr.state === "open") {
		print(
			style.warn(
				`PR #${pr.number} is still open. Deleting its preview deployments will break the live preview link.`
			)
		);
		print(style.warn("Nothing is pre-selected — check the deployments you want to remove."));
		print("");
	}

	// ── 3. Interactive selection ────────────────────────────────────────
	const choices = deployments.map((d) => {
		const label = d.id.includes(":") ? d.id.split(":").pop()! : d.id;
		const date = d.createdAt ? style.dim(d.createdAt.slice(0, 10)) : "";
		return {
			name: `${label}  ${date}  ${style.dim(d.url)}`,
			value: d.id,
			checked: pr.state !== "open",
		};
	});

	let selected: string[];
	if (input.yes) {
		selected = deployments.map((d) => d.id);
	} else {
		try {
			selected = await checkbox({
				message: "Select deployments to delete (space to toggle, a to select all, enter to confirm):",
				choices,
			});
		} catch {
			// Ctrl-C
			print(style.dim("Aborted."));
			return { pr, branch, found: deployments.length, deleted: 0, status: "aborted" };
		}
	}

	if (selected.length === 0) {
		print(style.dim("Nothing selected — no deployments deleted."));
		return { pr, branch, found: deployments.length, deleted: 0, status: "aborted" };
	}

	// ── 4. Delete ───────────────────────────────────────────────────────
	print("");
	try {
		const count = await deploy.deletePreviewDeployments(input.project, selected);
		print(style.success(`Deleted ${count} deployment${count === 1 ? "" : "s"}.`));
		const domain = await tearDownDomain();
		const apiEnv = await tearDownApiEnv();
		const failed = [domain, apiEnv].find((report) => report?.status === "fail");
		const status = failed ? "fail" : "ok";
		logger.info(
			{ pr: pr.number, branch, found: deployments.length, deleted: count, status },
			"cleanup-preview: done"
		);
		return {
			pr,
			branch,
			found: deployments.length,
			deleted: count,
			status,
			...(failed ? { message: failed.message } : {}),
			...(domain ? { domain } : {}),
			...(apiEnv ? { apiEnv } : {}),
		};
	} catch (err) {
		const message = errorMessage(err);
		print(style.fail(message));
		logger.warn(
			{ pr: pr.number, branch, found: deployments.length, reason: message, status: "fail" },
			"cleanup-preview: done"
		);
		return { pr, branch, found: deployments.length, deleted: 0, status: "fail", message };
	}
}
