// Builds the yargs program, runs it and maps every domain error to an exit code. Kept apart from `cli.ts` (the bin
// entry) so tests call `run()` with fake adapters, a captured Io and a throwing `exit`.

import yargs from "yargs";

import { ensureCommand } from "./commands/ensure";
import { type Adapters, createAdapters } from "./config";
import { MissingConfigError, NotFoundError, ProviderApiError } from "./domain/errors";
import { defaultIo, type Io } from "./output";

export interface RunOptions {
	/** Override the adapters (tests). Defaults to the environment-driven factory. */
	adapters?: Adapters;
	/** Override stdout and stderr (tests). */
	io?: Io;
	/** Override `process.exit` (tests). */
	exit?: (code: number) => never;
}

export async function run(argv: string[], options: RunOptions = {}): Promise<void> {
	const io = options.io ?? defaultIo;
	const adapters = options.adapters ?? createAdapters();
	const exit = options.exit ?? ((code: number) => process.exit(code));

	try {
		await yargs(argv)
			.scriptName("cli-adapter-template")
			.usage("Usage: $0 <command> [options]")
			.command(ensureCommand(adapters, io))
			.demandCommand(1)
			.strict()
			.recommendCommands()
			.alias({ h: "help", v: "version" })
			.help("h")
			.exitProcess(false)
			.fail(false)
			.parseAsync();
	} catch (e) {
		handleError(e, io, exit);
	}
}

/** The exit codes: 2 missing config, 3 not found, 4 provider API error, 1 anything else. */
function handleError(error: unknown, io: Io, exit: (code: number) => never): void {
	const label = io.colors.error("error:");
	if (error instanceof MissingConfigError) {
		io.stderr(`${label} ${error.message}`);
		io.stderr(
			`${io.colors.hint("hint:")} set ${io.colors.bold(error.variable)} in your environment (see .env.example)`
		);
		exit(2);
	}
	if (error instanceof NotFoundError) {
		io.stderr(`${label} ${error.message}`);
		exit(3);
	}
	if (error instanceof ProviderApiError) {
		io.stderr(`${label} ${io.colors.bold(error.provider)} API ${error.status}`);
		io.stderr(io.colors.hint(error.body));
		exit(4);
	}
	io.stderr(`${label} ${error instanceof Error ? error.message : String(error)}`);
	exit(1);
}
