import { execFileSync } from "node:child_process";

import type { NewExecOptions } from "../new.type.js";
import { withoutTokens } from "../without-tokens/index.js";

/**
 * Runs `cmd` with `args` in `opts.cwd`, printing to this terminal. `opts.env` is added to this process's environment;
 * with `opts.cleanEnv` the credential variables are removed from it first (`withoutTokens()`), for a step that runs code
 * the person did not write, such as the lifecycle scripts of a package install.
 */
export function defaultExec(cmd: string, args: string[], opts: NewExecOptions): void {
	const extra = opts.env ?? {};
	const needsEnv = opts.cleanEnv === true || Object.keys(extra).length > 0;
	execFileSync(cmd, args, {
		cwd: opts.cwd,
		stdio: opts.stdio,
		...(needsEnv ? { env: { ...(opts.cleanEnv ? withoutTokens(process.env) : process.env), ...extra } } : {}),
	});
}
