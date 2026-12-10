import { homedir } from "node:os";
import { join } from "node:path";

import { confirm } from "@inquirer/prompts";
import { createEnvLookup, isCI, PREFIX } from "@theholocron/env-utils/lookup";
import { onRetry } from "@theholocron/http-client";
import { addGlobalOptions } from "@theholocron/kyber/flags";
import { dryRunPreviewEnvVar, spawnChild } from "@theholocron/kyber/menu";
import { checkForUpdates } from "@theholocron/kyber/notifier";
import {
	commandFailureMessage,
	createRetryNotice,
	setProgressListener,
	startCommandProgress,
	stopCommandSpinner,
} from "@theholocron/kyber/ui";
import { LOG_LEVELS } from "@theholocron/observability/core";
import yargs from "yargs";
import { hideBin } from "yargs/helpers";

import { commandsInContext } from "../commands/contexts/index.js";
import { menuCommand } from "../commands/menu/menu.command.js";
import { commandSupportsDryRun, offerRealRun } from "../commands/offer-real-run/index.js";
import { COMMAND_REGISTRY } from "../interactive-menu/index.js";
import { buildCliLogger, getRunId, reportError } from "../observability/logger/index.js";
import { startThisRun, type ThisRun } from "../observability/record-this-run/index.js";
import { captureException, endSession, flush, init, startCommand } from "../observability/telemetry/index.js";
import { COMMAND_MODULES } from "./command-modules/index.js";
import { commandProgressLabel } from "./command-progress/index.js";
import { ownPackageJson } from "./own-package-json.js";

const env = createEnvLookup();

const { name: CLI_PACKAGE_NAME, version: CLI_VERSION } = ownPackageJson(import.meta.url);

/**
 * Error class names whose `.message` is a complete, actionable sentence: printed on its own, with no usage dump and no
 * stack trace. Any other error is printed too, so a command that throws a plain `Error` is never silent.
 */
const USER_FACING_ERRORS = new Set(["WorkspaceContextError", "ConfigFileError", "NonInteractiveError"]);

/**
 * Thrown by `.fail()` for a command line yargs rejects. Returning from `.fail()` lets yargs carry on to the command's
 * handler, so a misspelled `--dry-run` would write for real (#3177). The message is already printed when it is thrown.
 */
class RejectedCommandLine extends Error {}

/** Whether to print the correlation id at command end (`--debug` / `--verbose`). */
let printRunId = false;

init(CLI_VERSION);
setProgressListener(createRetryNotice(onRetry));
// The answer is kept in `HOLOCRON_CACHE_DIR`, `~/.cache/holocron` by default.
const updateCheckPromise = checkForUpdates({
	name: CLI_PACKAGE_NAME,
	currentVersion: CLI_VERSION,
	cacheDir: env.get("HOLOCRON_CACHE_DIR") ?? join(homedir(), ".cache", "holocron"),
	env: { CI: env.get("CI"), NO_UPDATE_NOTIFIER: env.get("NO_UPDATE_NOTIFIER") },
});

let finishCommand: (ok: boolean) => void = () => {};
/** What ran, for the offer to run it for real after a `--dry-run` of it. */
let ranWords: string[] = [];
let ranDryRun = false;
/** When the command started and what it was run with, for the command log; unset when no command ran (`--help`). */
let runLog: { startedAt: number; cwd: string; run: ThisRun } | undefined;
/** Set by `.fail()` once it has printed an error, so the outer catch doesn't repeat it. */
let errorReported = false;

try {
	await addGlobalOptions(
		yargs(hideBin(process.argv))
			.scriptName("")
			.usage("holocron <command> [options]")
			.version(CLI_VERSION)
			.alias("version", "v")
			// Keep everything after `--` in `argv['--']` instead of folding it into
			// `argv._`. `holocron run <task> [job] -- <args>` forwards `<args>` to the
			// underlying tool (`lhci autorun --config=…`, `turbo run build -- …`); the
			// telemetry command name reads `argv._` and must not pick these up.
			.parserConfiguration({ "populate--": true }),
		{
			describe: {
				dryRun:
					"Print what would be mutated without calling capability mutators. " +
					"Commands branch on this; read-only commands ignore it.",
				token:
					"Vendor token override for plugins. " +
					"Bare form: --token <value> (fallback for all plugins, single-plugin commands). " +
					"Keyed form: --token vendor=value (targets a specific provider; repeat for each). " +
					"Example: --token github=ghp_xxx --token vercel=v_yyy",
				cwd: "Directory to search for holocron.config.json",
			},
		}
	)
		// ── holocron's own global options (--dry-run, --token and --cwd are declared above) ──
		.option("skip-dry-run", {
			type: "boolean",
			default: false,
			describe:
				"Interactive mode only: skip the automatic dry-run preview for a " +
				"dry-run-capable command and run for real immediately.",
		})
		.option("org", {
			type: "string",
			describe:
				"Active org name for namespaced keyring lookup. " +
				"Overrides HOLOCRON_ORG env var and the `org` field in holocron.config.ts. " +
				"Example: --org theholocron",
		})
		.option("verbose", {
			type: "boolean",
			default: false,
			describe: "Set the log level to debug — full structured operational output.",
		})
		.option("debug", {
			type: "boolean",
			default: false,
			describe: "Print the run ID at command end for Axiom lookup. Does not change the log level.",
		})
		.option("quiet", {
			type: "boolean",
			default: false,
			describe: "Set the log level to error — suppress info and warn.",
		})
		.option("log", {
			type: "string",
			choices: LOG_LEVELS,
			describe:
				"Show structured logger output at this level. Local/interactive runs are " +
				"quiet by default (no console output regardless of level) — this opts back in.",
		})
		.middleware((argv) => {
			const name = (argv._ as string[]).slice(0, 3).join(" ") || "unknown";
			printRunId = Boolean(argv.debug || argv.verbose);
			ranWords = argv._.map(String);
			ranDryRun = argv.dryRun === true;
			// Establish the root logger first (command name + flags + env) so its
			// `runId` is available to tag telemetry events. Handlers that load a
			// config call `buildCliLogger(argv, { configLevel })` again to fold in
			// the lowest-priority level + Axiom-dataset sources.
			buildCliLogger(argv, { command: name, org: argv.org });
			// The command log and, when it is on for this run, its Discord thread (steps 6 and 7): started once the logger
			// exists, so the thread can copy the command's own log lines.
			const cwd = String(argv.cwd);
			runLog = {
				startedAt: Date.now(),
				cwd,
				run: startThisRun({ words: ranWords, args: process.argv.slice(2), cwd, org: argv.org }),
			};
			finishCommand = startCommand(name);
			// A spinner for the silent start (config, credentials, plugins, the first vendor call): it stops at the command's
			// first line of output or when a step draws its own, and does nothing off a terminal, in CI or with --quiet/--log
			// (`buildCliLogger` above has just set that). Commands that hand the terminal to a child process are exempt.
			const label = commandProgressLabel(argv._);
			if (label) startCommandProgress(label);
		})
		// ── commands ────────────────────────────────────────────────────────
		.command(COMMAND_MODULES)
		.command(menuCommand(CLI_VERSION) as never)
		.strict()
		.help()
		.epilogue(
			"Execution contexts:\n" +
				`  global      works from a bare 'npm i -g': ${commandsInContext("global").join(", ")}\n` +
				`  repo-aware  needs ./holocron.config in cwd: ${commandsInContext("repo-aware").join(", ")}\n` +
				`  workspace   also needs the plugin packages: ${commandsInContext("workspace").join(", ")}\n` +
				"  https://docs.theholocron.dev/holocron/execution-contexts"
		)
		.fail((msg, err) => {
			// A user-facing error (a `workspace` command with no resolvable
			// plugins, a missing `holocron.config`) — its message is the whole
			// story. Print that: no usage dump, no stack trace.
			if (err instanceof Error && USER_FACING_ERRORS.has(err.name)) {
				captureException(err);
				reportError(err.message);
				errorReported = true;
				process.exitCode = 1;
				return;
			}
			// Anything else a handler threw: hand back to the outer catch so
			// telemetry + the generic path own it.
			if (err) throw err;
			// A yargs validation failure (unknown command, missing positional):
			// keep yargs' own message, and stop before the handler runs.
			reportError(msg);
			errorReported = true;
			process.exitCode = 1;
			throw new RejectedCommandLine(msg);
		})
		.parse();
} catch (err) {
	// A typo on the command line is not a fault to report to the error tracker.
	if (!(err instanceof RejectedCommandLine)) captureException(err);
	// Whatever a handler threw is printed (unless `.fail()` already did): a command that throws a plain Error must
	// not exit 1 in silence. No stack trace either way; telemetry has it.
	if (!errorReported) reportError(commandFailureMessage(err));
	if (!process.exitCode) process.exitCode = 1;
} finally {
	// A command that ended without printing anything (or threw first) must not leave the spinner drawn.
	stopCommandSpinner();
}

finishCommand(!process.exitCode);
endSession();
// The command log (spec `tech-discord-notifications-v2`, step 6): one `command_run` event, and a line for an agent's run.
// Best effort and bounded; it never changes the exit code or the output.
if (runLog) {
	await runLog.run.record({
		startedAt: runLog.startedAt,
		cwd: runLog.cwd,
		words: ranWords,
		args: process.argv.slice(2),
		exitCode: Number(process.exitCode ?? 0),
	});
}
// `--debug` / `--verbose`: surface the correlation id for Axiom lookup. This is
// user-facing reference output (print semantics); cli.ts has no `print` injection.
const offered = await offerRealRun({
	words: ranWords,
	args: process.argv.slice(2),
	dryRun: ranDryRun,
	exitCode: Number(process.exitCode ?? 0),
	interactive: Boolean(process.stdin.isTTY && process.stdout.isTTY),
	ci: isCI(),
	preview: Boolean(env.get(dryRunPreviewEnvVar(PREFIX))),
	supportsDryRun: (words) => commandSupportsDryRun(words, COMMAND_REGISTRY),
	confirm: (message) => confirm({ message, default: false }),
	spawn: (args) => spawnChild(args),
});
if (offered !== undefined) process.exitCode = offered;
const rid = getRunId();
if (printRunId && rid) console.log(`Run ID: ${rid}`);
const notify = await updateCheckPromise;
notify?.();
await flush();
