import type { Logger } from "@theholocron/observability/core";

import type { PublicPackageEntry } from "../public-package-entry.type.js";
import type { PublishExecResult, PublishPrint, PublishReport } from "../publish.type.js";

/** Runs `npm`. With `inherit`, stdin, stdout and stderr belong to the terminal (npm prompts for the code) and nothing is captured. */
export type ApproveExec = (
	cmd: string,
	args: string[],
	opts: { cwd: string; inherit?: boolean }
) => Promise<PublishExecResult>;

export interface ApproveStagesInput {
	/** Working directory (the monorepo or package root). Defaults to process.cwd(). */
	cwd?: string;
	/** Only this version group's packages (a folder of the repo). */
	group?: string;
	/** Everything except these version groups. */
	excludeGroups?: readonly string[];
	/** Only these packages, each a name or its folder. */
	onlyPackages?: readonly string[];
	/** One-time password handed to every `npm stage approve`; without it npm prompts. */
	otp?: string;
	/** Approve without asking first (required without a terminal). */
	yes?: boolean;
	/** List what would be approved; approve nothing. */
	dryRun?: boolean;
	/** Asks the one question on a terminal; absent without one. */
	confirm?: (message: string) => Promise<boolean>;
	print?: PublishPrint;
	logger?: Logger;
	/** Injectable npm runner. The default never carries an npm token or the OTP variable into npm. */
	exec?: ApproveExec;
	/** Override the repository's packages (discovered from the workspace when omitted). */
	packages?: readonly PublicPackageEntry[];
}

export type ApproveStagesReport = Pick<PublishReport, "status" | "message"> & {
	/** Ids `npm stage approve` succeeded for. */
	approved: readonly string[];
	/** Ids it failed for. */
	failed: readonly string[];
};
