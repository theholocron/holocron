import { dirname } from "node:path";

import { ConfigError } from "@theholocron/kyber/config";
import { describeError, style } from "@theholocron/kyber/ui";

import { loadConfig } from "../../../config/index.js";
import { assertPluginsResolvable, PluginLoader } from "../../../plugin/index.js";
import { parseAppEnv } from "../../app-env/index.js";
import { findNativeApp } from "../find-native-app/index.js";
import { printNativeResult } from "../print-native-result/index.js";
import type { NativeDeployReport, RunNativeDeployInput } from "./run-native-deploy.type.js";

/**
 * `holocron deploy <app> --env preview|production` for an app the `native` provider builds (spec `tech-apple-apps`).
 * `preview` is TestFlight and `production` is the App Store, so there is no third word to learn. The word is looked up in
 * the config's `apps` first; anything that is no such app is `{ handled: false }` and `deploy` goes on as it always has.
 *
 * It never submits for review, never releases and never answers the store's own questions: the provider prepares the
 * version and a person does the rest. One environment at a time, because each uploads a build of its own. `--dry-run`
 * prints the commands, with the key and the build number left out, and needs no key.
 *
 * @param input - The words of the command, the folder and the runtime context.
 * @throws {ConfigError} When the config's `apps` are invalid.
 */
export async function runNativeDeploy(input: RunNativeDeployInput): Promise<NativeDeployReport> {
	if (input.app === undefined) return { handled: false };
	let loaded;
	try {
		/* v8 ignore next -- tests inject `load` */
		loaded = await (input.load ?? loadConfig)(input.cwd);
	} catch (error) {
		// A config that is missing or cannot be read is not this command's to report: `deploy` works without one.
		if (error instanceof ConfigError) throw error;
		return { handled: false };
	}
	const match = findNativeApp(loaded.resolved, input.app, dirname(loaded.filepath));
	if (!match) return { handled: false };

	/* v8 ignore next -- the console is only used outside tests, which inject `print` */
	const print = input.print ?? ((line: string) => console.log(line));
	const dryRun = Boolean(input.context.dryRun);
	const fail = (message: string): NativeDeployReport => {
		print(style.fail(`deploy: ${message}`));
		return { handled: true, status: "fail" };
	};
	print(style.header(`Holocron deploy ${match.app.name}${dryRun ? " (dry-run)" : ""}`));
	print("");

	let targets;
	try {
		targets = parseAppEnv(input.env).targets;
	} catch (error) {
		return fail(describeError(error));
	}
	if (targets.length !== 1) {
		return fail(
			"name one environment at a time: --env preview (TestFlight) or --env production (the App Store draft); each uploads a build of its own"
		);
	}
	const target = targets[0]!;

	/* v8 ignore start -- the real loader is only built outside tests, which always inject one */
	const loader =
		input.loader ??
		new PluginLoader(
			{ ...loaded.resolved, providers: { native: loaded.resolved.providers.native! } },
			input.context
		);
	/* v8 ignore stop */
	await loader.load();
	assertPluginsResolvable(loader, "deploy");
	if (!loader.has("native")) {
		const failure = loader.loadFailures().find((f) => f.key === "native");
		return fail(`the \`native\` provider is not available${failure ? ` (${describeError(failure.error)})` : ""}`);
	}
	const provider = loader.get("native");
	if (!provider.release) return fail(`the \`${provider.providerName}\` provider cannot release an app`);

	try {
		const outcome = await provider.release(match.app, target, {
			dryRun,
			allowDirty: input.allowDirty,
			onOutput: print,
		});
		printNativeResult(print, match.app.name, outcome);
		return { handled: true, status: outcome.status };
	} catch (error) {
		return fail(describeError(error));
	}
}
