import * as path from "node:path";

import { addGlobalOptions } from "@theholocron/kyber/flags";
import { checkForUpdates } from "@theholocron/kyber/notifier";
import yargs from "yargs";
import { hideBin } from "yargs/helpers";

import * as confCommand from "@/commands/conf";
import * as logCommand from "@/commands/log";
import { CLIError } from "@/errors";
import { captureException, endSession, flush, init, startCommand } from "@/telemetry";
import * as utils from "@/utils";

import pkg from "../package.json" with { type: "json" };

const { parser } = utils.env;

export interface CLIOptions {
	d?: boolean;
	debug?: boolean;
	/** From kyber's global options: print what would change without changing it. */
	dryRun?: boolean;
	verbose?: boolean;
}

process.on("unhandledRejection", (err) => {
	captureException(err);
	utils.log.error("cli", err instanceof CLIError ? err.message : String(err));
	process.exitCode = 1;
});

init(pkg.version);
let finishCommand: (ok: boolean) => void = () => {};

try {
	(await addGlobalOptions(yargs(hideBin(process.argv)))
		.middleware((argv) => {
			const name = (argv._ as string[]).slice(0, 2).join(" ") || "unknown";
			finishCommand = startCommand(name);
		})
		.scriptName("cli-template")
		.usage("Usage: $0 <command> [options]")
		.command(confCommand as never)
		.command(logCommand as never)
		.demandCommand()
		// No yargs .env(): with .strict() it turns every CLI_TEMPLATE_* variable (the Sentry DSN, the opt-out) into an
		// unknown argument. The defaults of the options below read their variables through utils.env.parser instead.
		.completion()
		.recommendCommands()
		.options({
			d: {
				alias: ["debug"],
				default: Boolean(utils.config.get("preferences.debug")) || Boolean(parser.get("debug")) || false,
				describe: "Turn on debugging mode",
				type: "boolean",
				global: true,
				hidden: true,
			},
			verbose: {
				default: Boolean(parser.get("verbose")) || false,
				describe: "Turn on verbose logging",
				type: "boolean",
				global: true,
			},
		})
		.alias({ h: "help", v: "version" })
		.strict()
		.help("h")
		.version()
		.epilogue(`© 2024-${new Date().getFullYear()} The Holocron, Inc. All rights reserved.`).argv) as CLIOptions;
} catch (err) {
	captureException(err);
	process.exitCode = 1;
} finally {
	finishCommand(!process.exitCode);
	endSession();
	await flush();
}

// Best-effort and at most once a day; says nothing in CI or with NO_UPDATE_NOTIFIER set.
const notice = await checkForUpdates({
	name: pkg.name,
	currentVersion: pkg.version,
	cacheDir: path.join(path.dirname(utils.config.get("preferences.logs")), "update-check"),
});
notice?.();
