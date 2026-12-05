import { spawnSync } from "node:child_process";

import type { GhResult } from "../new.type.js";

/** Runs `gh` with `args` and returns what it gave back, without printing it. */
export function defaultGh(args: string[]): GhResult {
	const result = spawnSync("gh", args, { encoding: "utf8" });
	return { status: result.status, stdout: result.stdout ?? "", ...(result.error ? { error: result.error } : {}) };
}
