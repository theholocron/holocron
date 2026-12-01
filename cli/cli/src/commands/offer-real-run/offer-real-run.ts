import type { OfferRealRunInput } from "./offer-real-run.type.js";
import { withoutDryRun } from "./without-dry-run.js";

const INFO_FLAGS = new Set(["--help", "-h", "--version", "-v"]);

/**
 * After a person's own `--dry-run` ends well, asks at once whether to run the same command for real, and runs it with
 * `--dry-run` taken out. Nothing is asked when nobody is there to answer (no terminal, CI), when the menu's preview is
 * running (it asks its own question), when the dry run failed, when the command has no dry run to speak of, or when
 * help or the version was what was shown. The default is no.
 *
 * @param input - The run that just ended, and the seams to ask and to run again.
 * @returns The exit code of the real run, or `undefined` when nothing was offered or the answer was no.
 */
export async function offerRealRun(input: OfferRealRunInput): Promise<number | undefined> {
	if (!input.dryRun || input.exitCode !== 0) return undefined;
	if (!input.interactive || input.ci || input.preview) return undefined;
	if (input.args.some((arg) => INFO_FLAGS.has(arg))) return undefined;
	if (!input.supportsDryRun(input.words)) return undefined;
	if (!(await input.confirm("Dry run complete — run it for real?"))) return undefined;
	return input.spawn(withoutDryRun(input.args));
}
