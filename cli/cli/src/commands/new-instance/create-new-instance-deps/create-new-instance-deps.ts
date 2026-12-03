import type { InstanceSeamContext } from "../new-instance.type.js";
import { createReadSeams } from "../read-seams/create-read-seams/create-read-seams.js";
import type { NewInstanceDeps } from "../run-new-instance/run-new-instance.type.js";
import { createWriteSeams } from "../write-seams/write-seams.js";

/**
 * The real seams of `holocron new instance` (spec `tech-new-instance-command`): the read ones (`load`,
 * `readEnvironment`, `readBack`) and the write ones (the project, a generated value, the GitHub App, the import file,
 * `sync`, `deploy` and the question), one object for `runNewInstance()`. Every seam returns an outcome that names no
 * value; the write seams never throw but for the question without a terminal.
 *
 * @param context - Where the command runs and how it was asked to.
 */
export function createNewInstanceDeps(context: InstanceSeamContext): NewInstanceDeps {
	return { ...createReadSeams(context), ...createWriteSeams(context) };
}
