import { repoSlug } from "../../credentials-environments/index.js";
import { createCommandRunDeps } from "../command-run-deps/index.js";
import { detectActor } from "../detect-actor/index.js";
import { getLogger } from "../logger/index.js";
import { recordCliRun } from "../record-cli-run/index.js";
import type { ThisRunInput } from "./record-this-run.type.js";

/**
 * Record the command that just ended with the real logger, environment, clock, git remote and plugin loader. This is
 * the one call `cli.ts` makes; the parts are tested apart (`recordCliRun()` and `recordCommandRun()`).
 *
 * @param input - The finished command.
 */
export function recordThisRun(input: ThisRunInput): Promise<void> {
	return recordCliRun(input, {
		record: createCommandRunDeps({ cwd: input.cwd, org: input.org, logger: getLogger() }),
		actor: detectActor(),
		now: Date.now,
		repo: (cwd) => repoSlug(cwd).catch(() => undefined),
	});
}
