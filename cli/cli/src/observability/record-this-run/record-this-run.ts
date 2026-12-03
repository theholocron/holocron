import { repoSlug } from "../../credentials-environments/index.js";
import { commandPath } from "../command-path/index.js";
import type { CommandRunDepsInput } from "../command-run-deps/index.js";
import { createCommandRunDeps } from "../command-run-deps/index.js";
import { detectActor } from "../detect-actor/index.js";
import { isInfoRun } from "../is-info-run/index.js";
import { setLogTap } from "../log-tap/index.js";
import { getLogger } from "../logger/index.js";
import { recordCliRun } from "../record-cli-run/index.js";
import type { ThisRun, ThisRunInput, ThisRunStart } from "./record-this-run.type.js";

/** The CLI's logger as it is when a line is written: a handler may rebuild the root logger after the command starts. */
const currentLogger: CommandRunDepsInput["logger"] = {
	info: (objOrMsg: Record<string, unknown> | string, msg?: string) =>
		(getLogger().info as (a: Record<string, unknown> | string, b?: string) => void)(objOrMsg, msg),
	flush: () => getLogger().flush(),
};

/**
 * Start recording the command that is about to run, with the real logger, environment, clock, git remote and plugin
 * loader. Besides keeping what `recordThisRun()` needs, this is where the run's Discord thread opens (step 7, spec
 * `tech-discord-notifications-v2`), in the background, so the command's own log lines can stream into it. A `--help` or
 * `--version` run starts nothing.
 *
 * @param start - The command as it starts.
 * @returns What `cli.ts` calls once the command has ended.
 */
export function startThisRun(start: ThisRunStart): ThisRun {
	const actor = detectActor();
	const record = isInfoRun(start.args)
		? undefined
		: createCommandRunDeps({
				cwd: start.cwd,
				org: start.org,
				command: commandPath(start.words),
				actor,
				logger: currentLogger,
			});
	return {
		async record(input: ThisRunInput): Promise<void> {
			if (!record) return;
			await recordCliRun(input, {
				record,
				actor,
				now: Date.now,
				repo: (cwd) => repoSlug(cwd).catch(() => undefined),
			});
			setLogTap(undefined);
		},
	};
}
