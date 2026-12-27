import { dirname } from "node:path";

import { ConfigError } from "@theholocron/kyber/config";
import {
	type CheckRow,
	describeError,
	printCheckRows,
	printCheckSummary,
	style,
	summariseChecks,
} from "@theholocron/kyber/ui";

import { loadConfig } from "../../../config/index.js";
import { assertPluginsResolvable, PluginLoader } from "../../../plugin/index.js";
import { findNativeApp } from "../find-native-app/index.js";
import type { NativeRunReport, RunNativeAppInput } from "./run-native-app.type.js";

const row = (id: string, status: CheckRow["status"], detail: string, problems: string[] = []): CheckRow => ({
	id,
	title: id,
	status,
	detail,
	problems,
});

/**
 * `holocron run build <app>` and `holocron run test:unit <app>` (also `run test unit <app>`) for an app the `native`
 * provider builds (spec `tech-apple-apps`). The word is looked up in the config's `apps` before turbo and before the
 * `[job]` argument, so a repository's own jobs and `run ci` go on exactly as before: with no `native` provider, no such
 * app or no config at all the report is `{ handled: false }` and nothing is printed or loaded.
 *
 * It never touches an installed app, and with `--dry-run` it prints the commands the provider would run and runs none.
 * Off a Mac the provider answers `skip` with the reason, and so does this report (exit code 0).
 *
 * @param input - The words of the command, the folder and the runtime context.
 * @throws {ConfigError} When the config's `apps` are invalid.
 */
export async function runNativeApp(input: RunNativeAppInput): Promise<NativeRunReport> {
	const word = input.task === "test" && input.job === "unit" ? input.args[0] : input.job;
	if (word === undefined) return { handled: false };
	let loaded;
	try {
		loaded = await (input.load ?? loadConfig)(input.cwd);
	} catch (error) {
		// A config that is missing or cannot be read is not this command's to report: `run` works without one.
		if (error instanceof ConfigError) throw error;
		return { handled: false };
	}
	const repoRoot = dirname(loaded.filepath);
	const match = findNativeApp(loaded.resolved, word, repoRoot);
	if (!match) return { handled: false };

	/* v8 ignore next -- the console is only used outside tests, which inject `print` */
	const print = input.print ?? ((line: string) => console.log(line));
	const dryRun = Boolean(input.context.dryRun);
	const finish = (rows: CheckRow[], status: "ok" | "fail" | "skip"): NativeRunReport => {
		printCheckRows(rows, print);
		printCheckSummary(summariseChecks(rows), print);
		return { handled: true, status };
	};
	print(style.header(`Holocron run ${input.task} ${match.app.name}${dryRun ? " (dry-run)" : ""}`));
	print("");

	const action =
		input.task === "build" ? "build" : input.task === "test:unit" || input.task === "test" ? "test" : undefined;
	if (action === undefined || (input.task === "test" && input.job !== "unit")) {
		return finish(
			[row(match.app.name, "fail", `a native app runs \`build\` and \`test:unit\`, not \`${input.task}\``)],
			"fail"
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
	assertPluginsResolvable(loader, "run");
	if (!loader.has("native")) {
		const failure = loader.loadFailures().find((f) => f.key === "native");
		return finish(
			[
				row(
					match.app.name,
					"fail",
					`the \`native\` provider is not available${failure ? ` (${describeError(failure.error)})` : ""}`
				),
			],
			"fail"
		);
	}
	const provider = loader.get("native");
	try {
		const result = await provider[action](match.app, { dryRun, onOutput: print });
		for (const command of result.commands) print(style.dim(`  $ ${command}`));
		const status = result.status === "ok" ? "ok" : result.status === "skip" ? "skip" : "fail";
		return finish([row(match.app.name, status, result.message)], result.status);
	} catch (error) {
		return finish([row(match.app.name, "fail", describeError(error))], "fail");
	}
}
