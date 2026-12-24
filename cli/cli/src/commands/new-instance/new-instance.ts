import { promptForPositionals } from "@theholocron/kyber/prompts";

import { getEntry } from "../../interactive-menu/index.js";
import type { GlobalArgs } from "../global-args/index.js";
import { tokenContext } from "../token-context/index.js";
import type { NewInstanceArgs } from "./new-instance.args.js";
import type { InstanceSeamContext, NewInstanceIo } from "./new-instance.type.js";
import { runNewInstance } from "./run-new-instance/run-new-instance.js";

/**
 * `holocron new instance <app> --env <target>` (spec `tech-new-instance-command`): reads the arguments, builds the real
 * seams and hands them to `runNewInstance()`, which prints its own rows. A run that stopped for a token or a step that did
 * not work is a non-zero exit; a "no" at the question is not.
 *
 * @param argv - The parsed arguments of `holocron new instance`.
 * @param io - Builds the seams, and the orchestrator when a test supplies another.
 */
export async function newInstance(
	argv: GlobalArgs & NewInstanceArgs & Record<string, unknown>,
	io: NewInstanceIo
): Promise<void> {
	const tokens = tokenContext(argv.token);
	if (!tokens) return;
	const [app] = await promptForPositionals(getEntry("new instance"), argv);
	const context: InstanceSeamContext = {
		cwd: argv.cwd,
		dryRun: argv.dryRun,
		tokens,
		...(argv.org ? { org: argv.org } : {}),
		print: (line) => console.error(line),
	};
	const result = await (io.run ?? runNewInstance)({
		app: app!,
		target: argv.env,
		deps: io.createDeps(context),
		...(argv.yes ? { yes: true } : {}),
		...(argv.dryRun ? { dryRun: true } : {}),
	});
	if (result.status === "fail" || result.status === "waiting") process.exitCode = 1;
}
