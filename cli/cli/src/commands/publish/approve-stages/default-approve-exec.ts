import { spawnSync } from "node:child_process";

import type { ApproveExec } from "./approve-stages.type.js";

/**
 * Approving needs the maintainer's own npm session and 2FA, never a token. So the child's environment drops
 * `HOLOCRON_NPM_TOKEN`, `NPM_TOKEN`, npm's own registry auth variable and `HOLOCRON_OTP` (the code, when given, is
 * an explicit `--otp` argument).
 */
export const defaultApproveExec: ApproveExec = async (cmd, args, opts) => {
	const env: Record<string, string | undefined> = { ...process.env };
	for (const key of Object.keys(env)) {
		if (
			key === "HOLOCRON_NPM_TOKEN" ||
			key === "NPM_TOKEN" ||
			key === "HOLOCRON_OTP" ||
			key.toLowerCase().endsWith(":_authtoken")
		) {
			delete env[key];
		}
	}
	const result = spawnSync(cmd, args, {
		cwd: opts.cwd,
		encoding: "utf8",
		stdio: opts.inherit ? "inherit" : ["inherit", "pipe", "pipe"],
		env,
	});
	return { exitCode: result.status ?? -1, stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
};
