import { spawnSync } from "node:child_process";

import { defaultProviderTokens } from "../../probe/probe-token/index.js";
import { providerTuples } from "../../provider-tuples/index.js";
import { createStartAgentPorts } from "../../start-agent/start-agent-ports/start-agent-ports.js";
import type { DoctorAgentPorts, RunDoctorAgentInput } from "../doctor-agent.type.js";

/** Whether `op` runs here. The real check; a test supplies its own. */
function opRuns(): boolean {
	const result = spawnSync("op", ["--version"], { stdio: "ignore" });
	return !result.error && result.status === 0;
}

/**
 * The real ports of `holocron doctor agent`: the launcher's own (the file system, the home directory, the `agent`
 * Environment's name and the read with the Service Account's token, from `createStartAgentPorts()`), whether `op` runs,
 * and every token the configured plugins declare.
 *
 * @param input - The loaded config and the context the command ran with.
 */
export function createDoctorAgentPorts(input: Pick<RunDoctorAgentInput, "loaded" | "context">): DoctorAgentPorts {
	const { context, loaded } = input;
	const { env, home, fs, environmentName, readEntries } = createStartAgentPorts({
		cwd: context.repoRoot,
		tokens: {
			...(context.cliToken ? { cliToken: context.cliToken } : {}),
			...(context.cliTokens ? { cliTokens: context.cliTokens } : {}),
		},
		...(context.org ? { org: context.org } : {}),
	});
	const tokensOf = defaultProviderTokens(loaded);
	return {
		env,
		home,
		fs,
		environmentName,
		readEntries,
		opInstalled: opRuns,
		declaredTokens: async () => {
			const providers = [...new Set(providerTuples(loaded.resolved.providers).map((tuple) => tuple.provider))];
			return (await Promise.all(providers.map((provider) => tokensOf(provider).catch(() => [])))).flat();
		},
	};
}
