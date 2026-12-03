import { NonInteractiveError } from "@theholocron/kyber/ui";

import type { InstanceSeamContext } from "../write-seams/write-seams.type.js";
import type { ConfirmSeamDeps } from "./confirm-seam.type.js";

const REAL: ConfirmSeamDeps = {
	isTTY: () => process.stdin.isTTY === true,
	// Loaded when asked, so nothing that bundles the CLI's modules pulls the prompt library in with them.
	ask: async (message) => {
		const { confirm } = await import("@inquirer/prompts");
		return confirm({ message, default: false });
	},
};

/**
 * The one question before the first write (spec `tech-new-instance-command`): prints what will be written, by name, and
 * asks. The orchestrator asks only when `--yes` was not given, so a run with no terminal and no `--yes` stops here.
 *
 * @throws {NonInteractiveError} When there is no terminal to ask on.
 */
export async function confirmSeam(
	context: InstanceSeamContext,
	lines: string[],
	deps: Partial<ConfirmSeamDeps> = {}
): Promise<boolean> {
	const real = { ...REAL, ...deps };
	for (const line of lines) context.print(line);
	if (!real.isTTY()) {
		throw new NonInteractiveError("new instance asks before it writes: run it on a terminal, or pass --yes");
	}
	return real.ask("Make these changes?");
}
