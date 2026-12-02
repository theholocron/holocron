import { commandFlagNames } from "../command-flag-names/index.js";
import { isCommandLogSkipped } from "../command-log-skipped/index.js";
import { commandPath } from "../command-path/index.js";
import { recordCommandRun } from "../record-command-run/index.js";
import type { CliRunDeps, CliRunInput } from "./record-cli-run.type.js";

/** Arguments that print help or the version instead of running a command. */
const INFO_FLAGS = new Set(["--help", "-h", "--version", "-v"]);

/**
 * Record the command that just ended (spec `tech-discord-notifications-v2`, step 6): the one call `cli.ts` makes after
 * the command's result is known. It turns what `cli.ts` has (yargs' words, the typed arguments, the start time and the
 * exit code) into the names and numbers `recordCommandRun()` takes, and never throws. `--help` and `--version` are not
 * commands that ran and are not recorded.
 *
 * @param input - The finished command.
 * @param deps - Who is running, the clock, the repository lookup and the recorder's dependencies.
 */
export async function recordCliRun(input: CliRunInput, deps: CliRunDeps): Promise<void> {
	try {
		const command = commandPath(input.words);
		if (input.args.some((arg) => INFO_FLAGS.has(arg)) || deps.record.disabled || isCommandLogSkipped(command))
			return;
		await recordCommandRun(
			{
				command,
				flags: commandFlagNames(input.args),
				exitCode: input.exitCode,
				durationMs: deps.now() - input.startedAt,
				repo: await deps.repo(input.cwd),
				actor: deps.actor,
			},
			deps.record
		);
	} catch {
		// Recording is best effort: it must not change a command's result.
	}
}
