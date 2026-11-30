import { lstatSync, readFileSync } from "node:fs";
import { homedir } from "node:os";

import { loadConfig } from "../../../config/index.js";
import { PluginLoader } from "../../../plugin/index.js";
import { applyResolvedConfig } from "../../apply-resolved-config/index.js";
import { resolveEnvironmentId } from "../../secrets-sync/resolve-environment-id/index.js";
import type { TokenFileFs } from "../agent-token-file/agent-token-file.type.js";
import { readAgentEntries } from "../read-agent-entries/read-agent-entries.js";
import type { ReadAgentEntriesDeps } from "../read-agent-entries/read-agent-entries.type.js";
import type { StartAgentPorts } from "../run-start-agent/run-start-agent.type.js";
import { spawnForeground } from "../spawn-foreground/spawn-foreground.js";
import type { StartAgentContext, StartAgentMachine } from "./start-agent-ports.type.js";

/** The real file system. A path that cannot be examined (missing, or no right to look) is treated as not there. */
function realFs(): TokenFileFs {
	return {
		platform: process.platform,
		uid: process.getuid?.(),
		lstat: (path) => {
			try {
				return lstatSync(path);
			} catch {
				return undefined;
			}
		},
		readFile: (path) => readFileSync(path, "utf8"),
	};
}

/** The real config, plugin loader and process environment the read of the `agent` Environment runs over. */
function realReadDeps(env: Record<string, string | undefined>): ReadAgentEntriesDeps {
	return {
		env,
		loadConfig,
		applyResolvedConfig,
		makeLoader: (resolved, context) => new PluginLoader(resolved, context),
	};
}

/**
 * The real ports of `holocron start agent` (spec `tech-agent-secrets`): this machine's file system, environment and home
 * directory, the repository's own `agent` Environment name, the vault read, and the foreground start.
 *
 * @param context - Where the command ran, and the `--token` and `--org` values.
 * @param machine - Parts of the machine to replace, for a test.
 */
export function createStartAgentPorts(context: StartAgentContext, machine: StartAgentMachine = {}): StartAgentPorts {
	const env = machine.env ?? process.env;
	const environmentFor = machine.environmentFor ?? ((layer, cwd) => resolveEnvironmentId(layer, { repoRoot: cwd }));
	return {
		env,
		home: machine.home ?? homedir(),
		fs: machine.fs ?? realFs(),
		environmentName: () => environmentFor("agent", context.cwd),
		readEntries: (environment, token) =>
			readAgentEntries(
				{
					environment,
					token,
					cwd: context.cwd,
					...(context.org ? { org: context.org } : {}),
					tokens: context.tokens,
				},
				machine.readDeps ?? realReadDeps(env)
			),
		spawn: spawnForeground,
	};
}
