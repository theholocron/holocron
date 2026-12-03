import { PREFIX } from "@theholocron/env-utils/lookup";
import { resolveValue } from "@theholocron/kyber/secrets";

import { resolveOrg } from "../../commands/resolve-org/index.js";
import { loadConfig, type LoadedConfig } from "../../config/index.js";
import type { Notifications } from "../../plugin/index.js";
import { PluginLoader } from "../../plugin/index.js";
import { commandLogDisabled } from "../command-log-disabled/index.js";
import { isCommandLogSkipped } from "../command-log-skipped/index.js";
import { type CommandThread, startCommandThread } from "../command-thread/index.js";
import { setLogTap } from "../log-tap/index.js";
import { notificationsOnlyConfig } from "../notifications-only-config/index.js";
import type { CommandRunDeps } from "../record-command-run/index.js";
import type { CommandRunDepsInput } from "./command-run-deps.type.js";

/** The channel a command run is posted to; the layout declares it (`.holocron/notifications.ts`). */
export const AGENT_LOG_CHANNEL = "agent-log";

/** The name of the channel's webhook secret, less the `HOLOCRON_` prefix: `NOTIFY_WEBHOOK_AGENT_LOG`. */
const AGENT_LOG_WEBHOOK_NAME = `NOTIFY_WEBHOOK_${AGENT_LOG_CHANNEL.toUpperCase().replaceAll("-", "_")}`;

/** A notifications provider that can post to a thread: it has all three of the methods a thread needs. */
type ThreadingProvider = Notifications & Required<Pick<Notifications, "sendWithId" | "startThread" | "postToThread">>;

/** Whether a provider has the three methods a command thread needs. */
function canThread(provider: Notifications): provider is ThreadingProvider {
	return (
		typeof provider.sendWithId === "function" &&
		typeof provider.startThread === "function" &&
		typeof provider.postToThread === "function"
	);
}

/**
 * The real dependencies of `recordCommandRun()`, and (step 7) the run's command thread, started here so that it opens
 * while the command runs. The config is read at most once, and only when the recorder or the thread asks for a setting
 * (a run that is left out for CI, test or the skip list never does); the plugin loader is built only when a post or a
 * thread is due, so a human run in the default modes never builds one. The post goes to every configured
 * `notifications` provider through its `send`, given the channel's webhook (`HOLOCRON_NOTIFY_WEBHOOK_AGENT_LOG`, read through `resolveValue()`); with none, nothing
 * is sent. A thread is opened on the first provider that has `sendWithId`,
 * `startThread` and `postToThread`, and the CLI logger's lines are copied into it through the log tap. Provider tokens
 * given with `--token` are not passed on.
 */
export function createCommandRunDeps(input: CommandRunDepsInput): CommandRunDeps {
	const disabled = input.disabled ?? commandLogDisabled();
	let loaded: Promise<LoadedConfig> | undefined;
	let providers: Promise<Notifications[]> | undefined;
	const load = (): Promise<LoadedConfig> => (loaded ??= loadConfig(input.cwd));
	const notifications = (): Promise<Notifications[]> =>
		(providers ??= (async () => {
			const { resolved } = await load();
			const loader = new PluginLoader(notificationsOnlyConfig(resolved), {
				repoRoot: input.cwd,
				org: resolveOrg({ org: input.org }, resolved),
			});
			await loader.load();
			return loader.has("notifications") ? loader.get("notifications") : [];
		})());

	let thread: CommandThread | undefined;
	if (!disabled && !isCommandLogSkipped(input.command)) {
		// An agent's run may post when it ends, and the config read and the plugin import take longer than the record may
		// wait then, so they start now, while the command runs. A person's run reads nothing unless the setting asks.
		if (input.actor.actor === "agent") void notifications().catch(() => undefined);
		thread = startCommandThread(input.command, {
			actor: input.actor,
			now: Date.now,
			mode: async () => (await load()).resolved.notifications?.commandThreads ?? "off",
			open: async (name) => {
				const provider = (await notifications()).find(canThread);
				if (!provider) return undefined;
				const anchor = await provider.sendWithId(AGENT_LOG_CHANNEL, `🧵 ${name}`);
				const opened = await provider.startThread(anchor, name);
				return { post: (lines) => provider.postToThread(opened.id, lines) };
			},
		});
		const started = thread;
		setLogTap((line) => started.push(line));
	}

	return {
		logger: input.logger,
		disabled,
		thread,
		mode: async () => (await load()).resolved.notifications?.commandLog ?? "agents",
		post: async (line) => {
			// The channel's own webhook, by the name `setup notifications` gives it: a provider's `send` reads only its one
			// default webhook, and given a URL it posts there. With none (an environment that does not list it) nothing is sent.
			const url = resolveValue([AGENT_LOG_WEBHOOK_NAME], undefined, { prefix: PREFIX });
			if (!url) return;
			await Promise.all((await notifications()).map((provider) => provider.send(url, line)));
		},
	};
}
