import { execFileSync } from "node:child_process";

import type { ReleaseGit } from "../release-changes/release-changes.type.js";

/** The most output of one git call, so a long range is read whole and not cut by Node's 1 MiB default. */
const MAX_BUFFER = 64 * 1024 * 1024;

/** The real `git`: runs it in `cwd` and returns its output; throws when git fails. */
export const runGit: ReleaseGit = (cwd, args) =>
	execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: MAX_BUFFER });
