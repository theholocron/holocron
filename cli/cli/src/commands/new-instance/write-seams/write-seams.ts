import { generateSecretValue } from "../../generated-secrets/index.js";
import { confirmSeam } from "../confirm-seam/confirm-seam.js";
import { createAppSeam } from "../create-app-seam/create-app-seam.js";
import { deploySeam } from "../deploy-seam/deploy-seam.js";
import { ensureProjectSeam } from "../ensure-project-seam/ensure-project-seam.js";
import { handOffSeam } from "../hand-off-seam/hand-off-seam.js";
import { syncSeam } from "../sync-seam/sync-seam.js";
import type { InstanceSeamContext, WriteSeams } from "./write-seams.type.js";

/**
 * The seams of `holocron new instance` that write something or ask (spec `tech-new-instance-command`): the project and
 * domain, a generated value, the GitHub App, the one import file, `sync`, `deploy` and the question. Each takes its
 * context from here and returns an outcome that names no value; none throws except the question, which throws
 * `NonInteractiveError` when there is no terminal. The read seams are made separately.
 *
 * @param context - Where the command runs and how it was asked to.
 */
export function createWriteSeams(context: InstanceSeamContext): WriteSeams {
	return {
		ensureProject: (setup, dryRun) => ensureProjectSeam(context, setup, dryRun),
		generate: (name) => generateSecretValue(name),
		createApp: (setup, collect) => createAppSeam(context, setup, collect),
		handOff: (entries, environment) => handOffSeam(context, entries, environment),
		sync: (setup) => syncSeam(context, setup),
		deploy: (setup) => deploySeam(context, setup),
		confirm: (lines) => confirmSeam(context, lines),
	};
}
