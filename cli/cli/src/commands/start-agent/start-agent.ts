import type { GlobalArgs } from "../global-args/index.js";
import { tokenContext } from "../token-context/index.js";
import { runStartAgent } from "./run-start-agent/run-start-agent.js";
import type { StartAgentIo } from "./start-agent.type.js";
import { createStartAgentPorts } from "./start-agent-ports/start-agent-ports.js";

/**
 * `holocron start agent -- <command>` (spec `tech-agent-secrets`): reads the arguments, builds the real ports and hands
 * them to `runStartAgent()`, which prints its own rows. The program after `--` runs in the foreground, and the exit code
 * is its own; a check that stopped the launch is 1.
 *
 * @param argv - The parsed arguments, with everything after `--` in `argv["--"]`.
 * @param io - Builds the ports, and the launcher when a test supplies another.
 */
export async function startAgent(argv: GlobalArgs & Record<string, unknown>, io: StartAgentIo = {}): Promise<void> {
	const tokens = tokenContext(argv.token);
	if (!tokens) return;
	const command = (argv["--"] as string[] | undefined) ?? [];
	const ports = (io.createPorts ?? createStartAgentPorts)({
		cwd: argv.cwd,
		tokens,
		...(argv.org ? { org: argv.org } : {}),
	});
	const result = await (io.run ?? runStartAgent)({ command, ports, ...(argv.dryRun ? { dryRun: true } : {}) });
	if (result.exitCode !== 0) process.exitCode = result.exitCode;
}
