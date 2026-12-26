import type { ProgressExemption } from "./command-progress.type.js";

/**
 * The commands that get no start-up spinner, each with its reason. They hand the terminal to something else, a child
 * process or the person, whose output the CLI cannot see: a spinner would be drawn over it. Every other command gets one,
 * so a new command is covered with no wiring (see `startCommandProgress()` in `@theholocron/kyber/ui`).
 */
export const PROGRESS_EXEMPT: readonly ProgressExemption[] = [
	{ command: "run", reason: "runs the repo's own tools, which write to the terminal themselves" },
	{
		command: "deploy",
		exact: true,
		reason: "builds the app and uploads it with child processes that write to the terminal",
	},
	{ command: "deploy on-release", reason: "runs each package's deploy script, which writes to the terminal" },
	{ command: "publish", reason: "runs npm and git, which write to the terminal and may ask for a one-time code" },
	{ command: "upgrade", reason: "runs the package manager, which writes to the terminal" },
	{ command: "dev", reason: "supervises the app and a tunnel for as long as they run" },
	{ command: "new tunnel", reason: "runs cloudflared in the foreground for as long as it runs" },
	{ command: "new repo", reason: "asks its own questions and runs the package manager" },
	{ command: "new plugin", reason: "asks its own questions and runs the package manager" },
	{ command: "clone", reason: "runs git, which writes its own progress" },
	{ command: "install skills", reason: "runs the skills installer, which writes to the terminal" },
	{
		command: "install",
		exact: true,
		reason: "builds the app with Xcode, whose output goes to the terminal, and asks before it touches a device",
	},
	{ command: "update skills", reason: "runs the skills installer, which writes to the terminal" },
	{ command: "open requests", reason: "holds the terminal for the request tool until it is closed" },
	{ command: "open", exact: true, reason: "asks before it opens Xcode" },
	{ command: "start agent", reason: "hands the terminal to the agent" },
];

/** Whether `words` is `exemption`'s command, or one under it when it is not `exact`. */
function matches(words: readonly string[], exemption: ProgressExemption): boolean {
	const parts = exemption.command.split(" ");
	if (exemption.exact && words.length !== parts.length) return false;
	return parts.every((part, i) => words[i] === part);
}

/**
 * The spinner text for a command, `doctor secrets…`, or `undefined` when it gets none: no command words (the menu), or a
 * command in {@link PROGRESS_EXEMPT}.
 *
 * @param words - The command's words, `argv._`.
 */
export function commandProgressLabel(words: readonly (string | number)[]): string | undefined {
	const named = words.slice(0, 3).map(String);
	if (named.length === 0) return undefined;
	if (PROGRESS_EXEMPT.some((exemption) => matches(named, exemption))) return undefined;
	return `${named.join(" ")}…`;
}
