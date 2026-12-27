import { dirname } from "node:path";

import { describeError, style } from "@theholocron/kyber/ui";

import { loadConfig } from "../../../config/index.js";
import { assertPluginsResolvable, PluginLoader } from "../../../plugin/index.js";
import { findNativeApp, nativeApps, nativeProviderName } from "../find-native-app/index.js";
import { printNativeResult } from "../print-native-result/index.js";
import type { NativeCommandReport, RunNativeCommandInput } from "./run-native-command.type.js";

/**
 * `holocron install <app>` and `holocron open <app>` for an app of the `native` provider (spec `tech-apple-apps`). They
 * act on someone's real device or on the Applications folder, so:
 *
 * - without a terminal they need `--yes` (a dry run needs neither: it prints and runs nothing), and this is checked before
 *   the config is read or a provider is loaded;
 * - on a terminal without `--yes` they ask, after the provider has named the device and before it builds anything;
 * - `install` never uninstalls, and a failed build leaves the installed app alone (the provider's rule, see the plugin).
 *
 * An app that is not the provider's is an error that lists the ones that are, because `install` and `open` take no other
 * word than a subcommand.
 *
 * @param input - The words of the command, the folder, the runtime context and where a person's answers come from.
 * @throws {ConfigError} When the config's `apps` are invalid.
 */
export async function runNativeCommand(input: RunNativeCommandInput): Promise<NativeCommandReport> {
	/* v8 ignore next -- the console is only used outside tests, which inject `print` */
	const print = input.print ?? ((line: string) => console.log(line));
	const dryRun = Boolean(input.context.dryRun);
	const fail = (message: string): NativeCommandReport => {
		print(style.fail(`${input.verb}: ${message}`));
		return { status: "fail" };
	};
	print(style.header(`Holocron ${input.verb} ${input.app}${dryRun ? " (dry-run)" : ""}`));
	print("");

	if (!dryRun && !input.terminal && !input.yes) {
		return fail(
			`this acts on ${input.verb === "install" ? "a real device or your Applications folder" : "your Xcode"}; with no terminal to ask on, pass --yes to go ahead (or --dry-run to see what would run)`
		);
	}

	/* v8 ignore next -- tests inject `load` */
	const loaded = await (input.load ?? loadConfig)(input.cwd);
	const repoRoot = dirname(loaded.filepath);
	const match = findNativeApp(loaded.resolved, input.app, repoRoot);
	if (!match) {
		const known = nativeApps(loaded.resolved, repoRoot).map((app) => app.name);
		return fail(
			nativeProviderName(loaded.resolved) === undefined
				? `no \`native\` provider is configured, so "${input.app}" is no app of this repository (set providers.native)`
				: `no app named "${input.app}" is built by the native provider${known.length ? ` (apps: ${known.join(", ")})` : ""}`
		);
	}

	/* v8 ignore start -- the real loader is only built outside tests, which always inject one */
	const loader =
		input.loader ??
		new PluginLoader(
			{ ...loaded.resolved, providers: { native: loaded.resolved.providers.native! } },
			input.context
		);
	/* v8 ignore stop */
	await loader.load();
	assertPluginsResolvable(loader, input.verb);
	if (!loader.has("native")) {
		const failure = loader.loadFailures().find((f) => f.key === "native");
		return fail(`the \`native\` provider is not available${failure ? ` (${describeError(failure.error)})` : ""}`);
	}
	const provider = loader.get("native");

	const confirm = async (summary: string): Promise<boolean> => {
		if (input.yes || !input.terminal || !input.ask) return input.yes;
		return input.ask(summary);
	};
	try {
		const outcome =
			input.verb === "install"
				? await provider.install(match.app, {
						dryRun,
						register: input.register,
						confirm,
						onOutput: print,
						...(input.device ? { device: input.device } : {}),
						...(input.terminal && input.pick ? { choose: input.pick } : {}),
					})
				: await provider.open(match.app, { dryRun, confirm, onOutput: print });
		printNativeResult(print, match.app.name, outcome);
		return { status: outcome.status };
	} catch (error) {
		return fail(describeError(error));
	}
}
