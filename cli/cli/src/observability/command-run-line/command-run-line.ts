import type { CommandRunLineInput } from "./command-run-line.type.js";

/**
 * The one line posted for a command run: `🤖 claude ran sync specs --dry-run (exit 0, 1.2s) in theholocron/holocron`.
 * Text only, from names the CLI itself checked: the actor's name, the command words, flag names, the exit code, the
 * duration and the repository.
 */
export function commandRunLine(input: CommandRunLineInput): string {
	const who = input.actor.actor === "agent" ? `🤖 ${input.actor.agent ?? "unknown"}` : "🧑 human";
	const flags = input.flags.map((name) => (name.length === 1 ? `-${name}` : `--${name}`));
	const ran = [input.command, ...flags].join(" ");
	const where = input.repo ? ` in ${input.repo}` : "";
	return `${who} ran ${ran} (exit ${input.exitCode}, ${(input.durationMs / 1000).toFixed(1)}s)${where}`;
}
