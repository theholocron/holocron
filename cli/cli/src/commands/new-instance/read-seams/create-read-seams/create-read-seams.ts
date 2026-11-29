import type { NewInstanceDeps } from "../../run-new-instance/run-new-instance.type.js";
import type {
	InstanceSeamContext,
	InstanceSession,
	ReadSeamPorts,
} from "../instance-seam-context/instance-seam-context.type.js";
import { loadInstance } from "../load-instance/load-instance.js";
import { openInstanceSession } from "../open-instance-session/open-instance-session.js";
import { readInstanceBack } from "../read-instance-back/read-instance-back.js";
import { readInstanceEnvironment } from "../read-instance-environment/read-instance-environment.js";
import { createReadPorts } from "../read-ports/read-ports.js";

/**
 * The real read seams of `holocron new instance`: `load` (the app's and the root's configs, opened once and kept for the
 * run), `readEnvironment` (an Environment's entries through the app's vault, in memory) and `readBack` (the webhook, the
 * GitHub App and the secrets, as rows). Nothing here writes. `readEnvironment` and `readBack` need `load` to have run, as
 * the orchestrator does first; without it they say so instead of reading a config nobody opened.
 *
 * @param context - The run's context.
 * @param ports - What touches the file system, the plugins and the network; the real ones by default.
 */
export function createReadSeams(
	context: InstanceSeamContext,
	ports: ReadSeamPorts = createReadPorts()
): Pick<NewInstanceDeps, "load" | "readEnvironment" | "readBack"> {
	let session: InstanceSession | undefined;
	return {
		async load(app, target) {
			session = await openInstanceSession(app, context, ports);
			return loadInstance({ app, target, session, ports });
		},
		async readEnvironment(environment, valuesFor) {
			if (!session) return { status: "unreadable", reason: "the instance's config has not been loaded yet" };
			const vault = session.appLoader.has("vault") ? session.appLoader.get("vault") : undefined;
			return readInstanceEnvironment({ vault, environment, valuesFor });
		},
		async readBack(setup) {
			if (!session) {
				return [
					{
						id: "instance:read-back",
						title: "the read-backs",
						status: "fail",
						detail: "the instance's config has not been loaded yet",
						problems: [],
					},
				];
			}
			return readInstanceBack({ setup, session, ports });
		},
	};
}
