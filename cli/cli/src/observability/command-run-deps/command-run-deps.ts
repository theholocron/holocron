import { resolveOrg } from "../../commands/resolve-org/index.js";
import { loadConfig, type LoadedConfig } from "../../config/index.js";
import { PluginLoader } from "../../plugin/index.js";
import { commandLogDisabled } from "../command-log-disabled/index.js";
import type { CommandRunDeps } from "../record-command-run/index.js";
import type { CommandRunDepsInput } from "./command-run-deps.type.js";

/** The channel a command run is posted to; the layout declares it (`.holocron/notifications.ts`). */
export const AGENT_LOG_CHANNEL = "agent-log";

/**
 * The real dependencies of `recordCommandRun()`. The config is read at most once, and only when the recorder asks for
 * the setting (a run that is left out for CI, test or the skip list never does); the plugin loader is built only when a
 * post is due, so a human run in the default `agents` mode never builds one. The post goes to every configured
 * `notifications` provider through its `send`, which reads its own webhook (`HOLOCRON_NOTIFY_WEBHOOK_AGENT_LOG`) and
 * throws when there is none: the recorder swallows that. Provider tokens given with `--token` are not passed on.
 */
export function createCommandRunDeps(input: CommandRunDepsInput): CommandRunDeps {
	let loaded: Promise<LoadedConfig> | undefined;
	const load = (): Promise<LoadedConfig> => (loaded ??= loadConfig(input.cwd));
	return {
		logger: input.logger,
		disabled: commandLogDisabled(),
		mode: async () => (await load()).resolved.notifications?.commandLog ?? "agents",
		post: async (line) => {
			const { resolved } = await load();
			const loader = new PluginLoader(resolved, {
				repoRoot: input.cwd,
				org: resolveOrg({ org: input.org }, resolved),
			});
			await loader.load();
			if (!loader.has("notifications")) return;
			await Promise.all(loader.get("notifications").map((provider) => provider.send(AGENT_LOG_CHANNEL, line)));
		},
	};
}
