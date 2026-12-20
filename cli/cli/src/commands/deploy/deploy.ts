/**
 * `holocron deploy` — trigger a deployment via the configured
 * `deployment` capability.
 *
 * Two modes, one command: `runDeploy` (the default — a Git branch,
 * `triggerDeployment()`) and `runDeployFromFiles` (`--files <dir>` —
 * a local directory of source files, `deployFunction()`, no linked
 * repo required — for a consumer with no Git history to deploy from,
 * e.g. Sentinel, shipped as an npm package). Separate functions, not
 * one branching `runDeploy`, because their inputs genuinely differ
 * (`branch` vs `dir`) and their result shapes differ too
 * (`DeploymentRecord` carries `status`/`branch`; `DeployFunctionResult`
 * is deliberately minimal, same as `DeployScriptResult` for Workers).
 *
 * Errors clearly when `deployment` isn't loaded (no provider declared
 * in `holocron.config.json`), or when the configured provider doesn't
 * implement `deployFunction` (it's optional on `Deployment` — not
 * every provider has a files-based deploy API).
 *
 * Dry-run skips the actual deploy call but still verifies the
 * deployment capability (and, for `--files`, `deployFunction`) is
 * present, so operators can sanity-check the wiring without spinning
 * up a build.
 *
 * **Both modes wait for the deployment to finish** (holocron#911): a
 * provider accepting the upload/trigger is not the deployment succeeding.
 * Vercel builds asynchronously — an `npm install` failure there leaves
 * the deployment in `ERROR` while production keeps serving the previous
 * one, and this command used to report `ok` regardless (found live:
 * Sentinel's holocron#910 deploy "succeeded" in CI, never went live). So
 * after triggering, {@link waitForDeployment} polls
 * `Deployment.getDeployment()` until a terminal state; only `ready` is
 * `ok`, while `error` / `cancelled` / a timeout are `fail` (non-zero exit
 * via `cli.ts`).
 */

import { readFileSync } from "node:fs";
import { relative, sep } from "node:path";

import { walkFilesSync } from "@theholocron/fs-utils";
import { style, withSpinner } from "@theholocron/kyber/ui";
import { errorMessage } from "@theholocron/misc-utils";

import { getLogger } from "../../observability/logger/index.js";
import {
	assertPluginsResolvable,
	type DeployFunctionResult,
	type Deployment,
	type DeploymentRecord,
	PluginLoader,
} from "../../plugin/index.js";
import type {
	DeployFilesReport,
	DeployReport,
	DeployWaitOptions,
	RunDeployFromFilesInput,
	RunDeployInput,
} from "./deploy.type.js";

const DEFAULT_WAIT_TIMEOUT_MS = 10 * 60_000;
const DEFAULT_WAIT_INTERVAL_MS = 5_000;

/** Tries for a files deployment whose install fails (the first plus two retries), and the waits between them (3 minutes in all). */
const DEFAULT_INSTALL_RETRY_ATTEMPTS = 3;
const DEFAULT_INSTALL_RETRY_DELAYS_MS = [60_000, 120_000];

const TERMINAL_STATUSES: ReadonlySet<DeploymentRecord["status"]> = new Set(["ready", "error", "cancelled"]);

/**
 * Polls `getDeployment(id)` until the deployment reaches a terminal status
 * (`ready` / `error` / `cancelled`). Throws on timeout — the caller turns
 * that into a `fail` report, same as a provider throwing mid-trigger.
 */
export async function waitForDeployment(
	deploy: Deployment,
	deploymentId: string,
	options: DeployWaitOptions = {}
): Promise<DeploymentRecord> {
	const timeoutMs = options.timeoutMs ?? DEFAULT_WAIT_TIMEOUT_MS;
	const intervalMs = options.intervalMs ?? DEFAULT_WAIT_INTERVAL_MS;
	const sleep = options.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
	const now = options.now ?? Date.now;

	const deadline = now() + timeoutMs;
	for (;;) {
		const record = await deploy.getDeployment(deploymentId);
		if (TERMINAL_STATUSES.has(record.status)) return record;
		if (now() >= deadline) {
			throw new Error(
				`deployment ${deploymentId} still ${record.status} after ${Math.round(timeoutMs / 1000)}s — check the provider's dashboard`
			);
		}
		await sleep(intervalMs);
	}
}

/** True for a deployment the provider ended in `error` because its package install failed. */
export function isInstallFailure(record: DeploymentRecord): boolean {
	return record.status === "error" && /\b(?:npm|pnpm|yarn) install\b/i.test(record.errorMessage ?? "");
}

/** One terminal, non-ready record as a single human-readable failure line. */
function terminalFailure(record: DeploymentRecord): string {
	return `deployment ${record.id} ended ${record.status}${record.errorMessage ? `: ${record.errorMessage}` : ""}`;
}

/**
 * Provider `url` fields (Vercel's REST API, at least) come back as bare
 * hostnames — `"my-app.vercel.app"`, no scheme — which terminals don't
 * linkify and browsers won't navigate to unmodified. Printed output
 * should be a URL a human can click/paste; structured log fields keep
 * the raw provider value as-is.
 */
function withScheme(url: string): string {
	return /^https?:\/\//.test(url) ? url : `https://${url}`;
}

export async function runDeploy(input: RunDeployInput): Promise<DeployReport> {
	const print = input.print ?? ((line: string) => console.log(line));
	const logger = input.logger ?? getLogger();
	const loader = input.loader ?? new PluginLoader(input.loaded.resolved, input.context);
	await loader.load();
	assertPluginsResolvable(loader, "deploy");

	const dryRun = input.context.dryRun ?? false;
	logger.info(
		{
			branch: input.branch,
			target: input.target ?? "preview",
			projectId: input.projectId,
			dryRun: dryRun || undefined,
		},
		"deploy: start"
	);

	print(
		style.header(
			`Holocron deploy — branch=${input.branch}${
				input.target ? `, target=${input.target}` : " (preview)"
			}${dryRun ? " (dry-run)" : ""}`
		)
	);

	if (!loader.has("deployment")) {
		throw new Error(
			"deployment capability is not configured — add a `deployment` provider to holocron.config.json"
		);
	}
	const deploy = loader.get("deployment");

	if (dryRun) {
		const message = `would: ${deploy.providerName}.triggerDeployment(projectId=${input.projectId}, branch=${input.branch}${
			input.target ? `, target=${input.target}` : ""
		}${input.noCache ? ", noCache" : ""})`;
		print(`  ${style.dim(`… ${message}`)}`);
		return { deployment: null, status: "dry-run", message };
	}

	try {
		const triggered = await withSpinner(
			`Deploying ${input.branch}${input.target ? ` → ${input.target}` : ""}…`,
			() =>
				deploy.triggerDeployment({
					projectId: input.projectId,
					branch: input.branch,
					...(input.gitBranch ? { gitBranch: input.gitBranch } : {}),
					...(input.target ? { target: input.target } : {}),
					...(input.previewKey && !input.target ? { previewKey: input.previewKey } : {}),
					...(input.noCache ? { noCache: true } : {}),
				})
		);
		logger.info({ status: triggered.status, url: triggered.url, id: triggered.id }, "deploy: triggered");
		const record = TERMINAL_STATUSES.has(triggered.status)
			? triggered
			: await withSpinner(`Waiting for ${withScheme(triggered.url)} to finish…`, () =>
					waitForDeployment(deploy, triggered.id, input.wait)
				);
		if (record.status !== "ready") {
			const message = terminalFailure(record);
			print(`  ${style.fail(`${message} — ${withScheme(triggered.url)}`)}`);
			logger.warn({ id: record.id, status: record.status, reason: record.errorMessage }, "deploy: failed");
			return { deployment: record, status: "fail", message };
		}
		print(`  ${style.success(`${record.status} — ${withScheme(triggered.url)}`)}`);
		logger.info({ status: record.status, url: triggered.url, id: record.id }, "deploy: ready");
		return { deployment: record, status: "ok" };
	} catch (err) {
		const message = errorMessage(err);
		print(`  ${style.fail(message)}`);
		logger.warn({ branch: input.branch, reason: message }, "deploy: failed");
		return { deployment: null, status: "fail", message };
	}
}

// Deliberately no "dist" here, unlike holocron new repo's own file-walker this
// was modeled on: --files exists specifically to deploy build output, so
// a directory literally named "dist" is exactly what a caller usually
// means to include, not exclude.
const SKIP_DIRS = [".git", "node_modules", ".turbo"];

const defaultWalkFiles = (dir: string): string[] => walkFilesSync(dir, { skip: SKIP_DIRS });

/** `holocron deploy --files <dir>` — the non-git counterpart to `runDeploy`. */
export async function runDeployFromFiles(input: RunDeployFromFilesInput): Promise<DeployFilesReport> {
	const print = input.print ?? ((line: string) => console.log(line));
	const logger = input.logger ?? getLogger();
	const loader = input.loader ?? new PluginLoader(input.loaded.resolved, input.context);
	await loader.load();
	assertPluginsResolvable(loader, "deploy");

	const dryRun = input.context.dryRun ?? false;
	const walkFiles = input.walkFiles ?? defaultWalkFiles;
	const readFile = input.readFile ?? ((p: string) => readFileSync(p, "utf8"));

	const files: Record<string, string> = {};
	for (const abs of walkFiles(input.dir)) {
		const rel = relative(input.dir, abs).split(sep).join("/");
		files[rel] = readFile(abs);
	}
	const fileCount = Object.keys(files).length;

	logger.info(
		{
			dir: input.dir,
			fileCount,
			target: input.target ?? "preview",
			projectId: input.projectId,
			dryRun: dryRun || undefined,
		},
		"deploy: start (files)"
	);

	print(
		style.header(
			`Holocron deploy — files=${input.dir} (${fileCount} file${fileCount === 1 ? "" : "s"})${
				input.target ? `, target=${input.target}` : " (preview)"
			}${dryRun ? " (dry-run)" : ""}`
		)
	);

	if (!loader.has("deployment")) {
		throw new Error(
			"deployment capability is not configured — add a `deployment` provider to holocron.config.json"
		);
	}
	const deploy = loader.get("deployment");
	if (!deploy.deployFunction) {
		throw new Error(
			`deployment provider "${deploy.providerName}" does not support deploying from files — deployFunction() is not implemented`
		);
	}

	if (dryRun) {
		const message = `would: ${deploy.providerName}.deployFunction(projectId=${input.projectId}, files=${fileCount}${
			input.target ? `, target=${input.target}` : ""
		})`;
		print(`  ${style.dim(`… ${message}`)}`);
		return { deployment: null, status: "dry-run", message };
	}

	try {
		const retry = input.retry ?? {};
		const attempts = Math.max(1, retry.attempts ?? DEFAULT_INSTALL_RETRY_ATTEMPTS);
		const delays = retry.delaysMs ?? DEFAULT_INSTALL_RETRY_DELAYS_MS;
		const sleep = retry.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
		let result: DeployFunctionResult;
		for (let attempt = 1; ; attempt++) {
			result = await withSpinner(
				`Deploying ${fileCount} file${fileCount === 1 ? "" : "s"} from ${input.dir}…`,
				() =>
					deploy.deployFunction!(input.projectId, {
						files,
						...(input.target ? { target: input.target } : {}),
						...(input.previewKey && !input.target ? { meta: { holocronPreview: input.previewKey } } : {}),
					})
			);
			logger.info({ url: result.url, id: result.deploymentId, attempt }, "deploy: triggered (files)");
			const record = await withSpinner(`Waiting for ${withScheme(result.url)} to finish…`, () =>
				waitForDeployment(deploy, result.deploymentId, input.wait)
			);
			if (record.status === "ready") break;
			// A deployment that failed to install right after a release usually means the registry had not caught up
			// with a version published seconds earlier (holocron#2406); only that is worth another try.
			if (isInstallFailure(record) && attempt < attempts) {
				const delayMs = delays[Math.min(attempt - 1, delays.length - 1)] ?? 0;
				print(
					`  ${style.warn(`${terminalFailure(record)} — ${withScheme(result.url)}; retrying in ${Math.round(delayMs / 1000)}s (attempt ${attempt + 1} of ${attempts})`)}`
				);
				logger.warn(
					{ id: record.id, reason: record.errorMessage, attempt },
					"deploy: install failed, retrying"
				);
				await sleep(delayMs);
				continue;
			}
			const base = terminalFailure(record);
			const message = isInstallFailure(record)
				? `${base} — ${withScheme(result.url)} (after ${attempt} attempt${attempt === 1 ? "" : "s"}). Redeploy by hand with \`pnpm --filter @theholocron/sentinel run deploy\` once npm serves the staged versions.`
				: base;
			print(`  ${style.fail(`${message}${isInstallFailure(record) ? "" : ` — ${withScheme(result.url)}`}`)}`);
			logger.warn(
				{ id: record.id, status: record.status, reason: record.errorMessage },
				"deploy: failed (files)"
			);
			return { deployment: result, status: "fail", message };
		}
		print(`  ${style.success(withScheme(result.url))}`);
		logger.info({ url: result.url, id: result.deploymentId }, "deploy: ready (files)");
		return { deployment: result, status: "ok" };
	} catch (err) {
		const message = errorMessage(err);
		print(`  ${style.fail(message)}`);
		logger.warn({ dir: input.dir, reason: message }, "deploy: failed (files)");
		return { deployment: null, status: "fail", message };
	}
}
