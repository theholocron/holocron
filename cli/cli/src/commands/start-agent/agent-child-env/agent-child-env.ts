import type { AgentChildEnv, AgentEntry, SkippedEntry } from "./agent-child-env.type.js";

/**
 * Names an Environment must not be able to set in an agent's process: the ones that decide which program runs, where it
 * looks for code or whose home it is. A variable of the `agent` Environment is a credential for a service; none of these
 * is, and one of them there would be a way to run something else.
 */
const PROTECTED = new Set([
	"PATH",
	"HOME",
	"USER",
	"LOGNAME",
	"SHELL",
	"PWD",
	"TMPDIR",
	"IFS",
	"ENV",
	"BASH_ENV",
	"NODE_OPTIONS",
	"NODE_PATH",
	"LD_PRELOAD",
	"LD_LIBRARY_PATH",
	"HOLOCRON_ENVIRONMENT",
	"ENVIRONMENT",
]);

const NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;

function whyNot(name: string, value: string): string | undefined {
	if (!NAME.test(name)) return "not a name a process environment can carry";
	if (name.startsWith("OP_")) return "a 1Password name: the agent is never given a way to sign in";
	if (PROTECTED.has(name) || name.startsWith("DYLD_")) return "decides what runs, so an Environment may not set it";
	if (value === "") return "blank: a slot nobody has filled in yet";
	return undefined;
}

/**
 * The environment an agent's process starts with (spec `tech-agent-secrets`): this machine's own, less every `OP_*` name
 * (so it can never sign in to 1Password itself), `HOLOCRON_ENVIRONMENT=agent` so the `holocron` CLI inside it reads the
 * `agent` layer and no other, and the variables of the `agent` Environment. A name that could change which program runs,
 * one that is blank and one a process cannot carry are left out and named with the reason; a value is never part of one.
 *
 * @param base - This machine's environment (`process.env`).
 * @param entries - The `agent` Environment's entries, read in memory.
 */
export function agentChildEnv(base: Record<string, string | undefined>, entries: readonly AgentEntry[]): AgentChildEnv {
	const env: Record<string, string> = {};
	for (const [name, value] of Object.entries(base)) {
		if (value === undefined || name.startsWith("OP_") || name === "HOLOCRON_AGENT_TOKEN_FILE") continue;
		env[name] = value;
	}
	// Both names, as `holocron dev` sets them: the CLI reads `HOLOCRON_ENVIRONMENT` first, a tool that reads the bare one agrees.
	env["HOLOCRON_ENVIRONMENT"] = "agent";
	env["ENVIRONMENT"] = "agent";
	const given: string[] = [];
	const skipped: SkippedEntry[] = [];
	for (const { name, value } of entries) {
		const reason = whyNot(name, value);
		if (reason !== undefined) {
			skipped.push({ name, reason });
			continue;
		}
		env[name] = value;
		given.push(name);
	}
	return { env, given, skipped };
}
