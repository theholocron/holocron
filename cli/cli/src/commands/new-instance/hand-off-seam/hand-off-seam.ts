import { findRootSync } from "@theholocron/fs-utils";
import { errorMessage } from "@theholocron/misc-utils";

import { handOffSecrets } from "../../secrets-handoff/secrets-handoff.js";
import type { InstanceEntry, InstanceOutcome } from "../run-new-instance/run-new-instance.type.js";
import type { InstanceSeamContext } from "../write-seams/write-seams.type.js";
import type { HandOffSeamDeps } from "./hand-off-seam.type.js";

const REAL: HandOffSeamDeps = {
	handOffSecrets,
	findRoot: (cwd) => findRootSync(cwd, "pnpm-workspace.yaml", { fallback: "start" }) as string,
	interactive: () => process.stdin.isTTY === true,
};

/**
 * Writes the one import file of the run (`handOffSecrets()`: private, mode 0600, never overwritten), waits for the person
 * to import it into the Environment and removes it (spec `tech-new-instance-command` step 5). The values go only into
 * that file: the outcome carries a reason, never a value. Never throws.
 */
export async function handOffSeam(
	context: InstanceSeamContext,
	entries: InstanceEntry[],
	environment: string,
	deps: Partial<HandOffSeamDeps> = {}
): Promise<InstanceOutcome> {
	const real = { ...REAL, ...deps };
	try {
		const result = await real.handOffSecrets({
			entries,
			base: real.findRoot(context.cwd),
			print: context.print,
			environment,
			interactive: real.interactive(),
		});
		if (result.status === "ok") return { status: "ok" };
		return {
			status: "fail",
			message: `the import file was not handed over${result.reason ? ` (${result.reason})` : ""}`,
		};
	} catch (err) {
		return { status: "fail", message: errorMessage(err) };
	}
}
