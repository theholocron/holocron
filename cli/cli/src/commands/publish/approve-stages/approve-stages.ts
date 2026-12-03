import { NonInteractiveError, pad, statusRow, style } from "@theholocron/kyber/ui";

import { getLogger } from "../../../observability/logger/index.js";
import { discoverPublicPackageEntries } from "../discover-public-package-entries.js";
import { MIN_STAGE_NPM_VERSION, npmVersionSupportsStage } from "../npm-version-supports-stage.js";
import { parseStageList } from "../parse-stage-list.js";
import type { PendingStage } from "../publish.type.js";
import { redactOtp } from "../redact-otp.js";
import { scopeOf } from "../scope-of.js";
import type { ApproveStagesInput, ApproveStagesReport } from "./approve-stages.type.js";
import { defaultApproveExec } from "./default-approve-exec.js";

/** Statuses of a stage that is over, so there is nothing left to approve. Anything else is treated as pending. */
const FINISHED = new Set(["approved", "rejected", "published", "cancelled", "canceled", "expired"]);

/** True when `npm stage list` reports the stage as still waiting (an unfamiliar or empty status counts as waiting). */
export function isPendingStage(stage: PendingStage): boolean {
	return !FINISHED.has(stage.status.trim().toLowerCase());
}

/**
 * `holocron publish approve`: approve, with `npm stage approve <id>`, the stages a first publish left pending for
 * this repository's packages. It uses the maintainer's own npm session (no token), and never stages, publishes or
 * logs in. One failed approval is a row and the next still runs.
 */
export async function approveStages(input: ApproveStagesInput = {}): Promise<ApproveStagesReport> {
	const print = input.print ?? ((line: string) => console.log(line));
	const logger = input.logger ?? getLogger();
	const cwd = input.cwd ?? process.cwd();
	const exec = input.exec ?? defaultApproveExec;
	const dryRun = input.dryRun ?? false;
	const { otp } = input;

	logger.info({ dryRun: dryRun || undefined }, "publish approve: start");
	const stop = (message: string): ApproveStagesReport => {
		print(statusRow("fail", [message]));
		logger.warn({ reason: message }, "publish approve: done");
		return { status: "fail", message, approved: [], failed: [] };
	};

	print("");
	const version = await exec("npm", ["--version"], { cwd });
	if (version.exitCode !== 0 || !npmVersionSupportsStage(version.stdout)) {
		return stop(
			`approving needs npm ${MIN_STAGE_NPM_VERSION} or later (found ${version.stdout.trim() || "none"}). Update npm, then re-run.`
		);
	}
	const listed = await exec("npm", ["stage", "list"], { cwd });
	if (listed.exitCode !== 0) {
		const detail = `${listed.stderr} ${listed.stdout}`.trim();
		return stop(
			`npm stage list failed (it needs your own npm login: run npm login first): ${detail || `exit ${listed.exitCode}`}`
		);
	}

	const names = new Set((input.packages ?? discoverPublicPackageEntries(cwd, scopeOf(input))).map((e) => e.name));
	const pending = parseStageList(listed.stdout).filter((s) => names.has(s.name) && isPendingStage(s));
	if (pending.length === 0) {
		print(statusRow("ok", ["no pending stages for this repository's packages"]));
		logger.info({}, "publish approve: done");
		return { status: "ok", approved: [], failed: [] };
	}

	const nameWidth = Math.max(...pending.map((s) => s.name.length));
	for (const s of pending) {
		print(`  ${pad(s.name, nameWidth)}  v${s.version}  ${s.id}  ${s.status || "pending"}`);
	}
	if (dryRun) {
		print("");
		for (const s of pending) print(style.dim(`  would run: npm stage approve ${s.id}${otp ? " --otp ***" : ""}`));
		print(style.dim(`  dry-run: ${pending.length} would be approved`));
		logger.info({ count: pending.length }, "publish approve: done");
		return { status: "dry-run", approved: [], failed: [] };
	}
	if (!input.yes) {
		if (!input.confirm)
			throw new NonInteractiveError("pass --yes to approve the pending stages without a terminal");
		if (!(await input.confirm(`Approve ${pending.length} pending stage(s)?`))) {
			print(statusRow("skip", ["nothing approved"]));
			return { status: "ok", approved: [], failed: [] };
		}
	}

	const approved: string[] = [];
	const failed: string[] = [];
	for (const s of pending) {
		const args = ["stage", "approve", s.id, ...(otp ? ["--otp", otp] : [])];
		const result = await exec("npm", args, { cwd, inherit: !otp });
		if (result.exitCode === 0) {
			approved.push(s.id);
			print(statusRow("ok", [pad(s.name, nameWidth), `approved (v${s.version})`]));
			continue;
		}
		failed.push(s.id);
		const detail = `${result.stderr} ${result.stdout}`.trim();
		const text = otp ? detail.split(otp).join("***") : detail;
		const shown = redactOtp(args, otp).join(" ");
		print(
			statusRow("fail", [pad(s.name, nameWidth), `not approved (npm ${shown} exited ${result.exitCode})`, text])
		);
	}

	print("");
	const summary = `${approved.length} approved, ${failed.length} failed`;
	print(failed.length > 0 ? style.fail(`  ${summary}`) : style.success(`  ${summary}`));
	logger.info({ approved: approved.length, failed: failed.length }, "publish approve: done");
	if (failed.length > 0) {
		return { status: "fail", message: `${failed.length} stage(s) not approved`, approved, failed };
	}
	return { status: "ok", approved, failed };
}
