// Output helpers. Every command writes through `Io`, so output is consistent and a test can capture it instead of
// printing. This is the one place that touches stdout, stderr and colour.

import chalk from "chalk";

/** Semantic colour palette: pure text-to-text render functions. */
export interface IoColors {
	/** A created resource or a finished step. */
	success(text: string): string;
	/** A hard failure. */
	error(text: string): string;
	/** A skip or an "already exists" outcome. */
	warn(text: string): string;
	/** A quiet hint. */
	hint(text: string): string;
	/** Emphasis without meaning. */
	bold(text: string): string;
	/** A resource name. */
	resource(text: string): string;
}

export interface Io {
	stdout: (line: string) => void;
	stderr: (line: string) => void;
	colors: IoColors;
}

// `NO_COLOR` and a non-terminal stdout both switch colour off (chalk reads them); tests use identity colours.
export const defaultIo: Io = {
	stdout: (line) => process.stdout.write(`${line}\n`),
	stderr: (line) => process.stderr.write(`${line}\n`),
	colors: {
		success: (s) => chalk.green(s),
		error: (s) => chalk.red(s),
		warn: (s) => chalk.yellow(s),
		hint: (s) => chalk.dim(s),
		bold: (s) => chalk.bold(s),
		resource: (s) => chalk.cyan.bold(s),
	},
};

/** Print `data` as one line of JSON when `json` is set, else the human line `render()` returns. */
export function emit(io: Io, json: boolean, data: unknown, render: () => string): void {
	io.stdout(json ? JSON.stringify(data) : render());
}
