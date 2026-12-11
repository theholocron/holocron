import type { ResolvedHolocronConfig } from "../../../config/index.js";
import type { PluginLoader } from "../../../plugin/index.js";
import { readDynamicConfig } from "../../read-dynamic-config/index.js";
import { runStep, type SetupStepResult } from "../run-step/index.js";

const CAPABILITY = "ci";
const STEP = "CircleCI dynamic configuration (advanced.setup_workflows)";

/**
 * `setup`'s step for a `side-by-side` CircleCI config (#3198): reads the project setting and turns it on only when it
 * is off. No rows, and no call, for any other config. A dry run reads and does not write. What cannot be read (no
 * plugin, token or project) is a skipped step with the reason; a refused write is a failed one, and the run goes on.
 */
export async function dynamicConfigStep(
	config: Pick<ResolvedHolocronConfig, "ci">,
	loader: PluginLoader,
	dryRun: boolean,
	cliToken?: string
): Promise<SetupStepResult[]> {
	const read = await readDynamicConfig(config, async () => loader, cliToken);
	if (read === undefined) return [];
	if (read.state === "unknown") {
		return [{ capability: CAPABILITY, step: STEP, status: "skip", message: read.reason }];
	}
	if (read.state === "on") return [{ capability: CAPABILITY, step: STEP, status: "ok", message: "already on" }];
	return [
		await runStep(CAPABILITY, STEP, dryRun, async () => {
			await read.enable();
			return "turned on";
		}),
	];
}
