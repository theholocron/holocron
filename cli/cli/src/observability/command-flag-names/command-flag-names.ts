/** Flags that are on every command and say nothing about what it did. */
const IGNORED = new Set(["help", "version", "h", "v"]);

/** A long flag's name as typed: letters, digits and dashes, starting with a letter. Anything else is not recorded. */
const LONG_NAME = /^[A-Za-z][A-Za-z0-9-]*$/;

/**
 * The **names** of the flags given on a command line (spec `tech-discord-notifications-v2`, step 6): `--dry-run`,
 * `--env=prod` and `-y` give `dry-run`, `env` and `y`. Never a value, never a positional.
 *
 * It reads the arguments as typed, not yargs' `argv`, because `argv` also holds every default and the camelCase twin of
 * each kebab-case flag. Reading stops at a bare `--` (what follows is for another program). A value that only looks like
 * a flag is still only a name, and a short cluster (`-abc`) or a name with other characters is left out, so a value
 * that starts with a dash cannot leak through.
 *
 * @param args - The command line without the program and script (`process.argv.slice(2)`).
 * @returns The names in the order first given, once each.
 */
export function commandFlagNames(args: readonly string[]): string[] {
	const names: string[] = [];
	for (const arg of args) {
		if (arg === "--") break;
		let name: string | undefined;
		if (arg.startsWith("--")) name = arg.slice(2).split("=")[0];
		else if (/^-[A-Za-z](=|$)/.test(arg)) name = arg.slice(1, 2);
		if (name === undefined || !LONG_NAME.test(name) || IGNORED.has(name) || names.includes(name)) continue;
		names.push(name);
	}
	return names;
}
