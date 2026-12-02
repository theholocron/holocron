import { createEnvLookup, holocronEnv } from "@theholocron/env-utils/lookup";

import type { CommandActor } from "./detect-actor.type.js";

/** The variable each known agent sets in the processes it starts, with the name the record gives that agent. */
const AGENT_VARIABLES: readonly (readonly [variable: string, agent: string])[] = [
	["CLAUDECODE", "claude"],
	["CODEX_SANDBOX", "codex"],
	["GEMINI_CLI", "gemini"],
];

/**
 * Who is running this command (spec `tech-discord-notifications-v2`, step 6). An agent when a known agent's variable is
 * set (`CLAUDECODE`, `CODEX_SANDBOX`, `GEMINI_CLI`, which names it) or when `HOLOCRON_ENVIRONMENT=agent`, which the
 * `start agent` launcher sets (named `unknown` when no variable says which agent it is); otherwise a human. Only the
 * presence of a variable is read, never its value.
 *
 * @param source - The environment to read; the process environment when left out.
 */
export function detectActor(source?: Record<string, string | undefined>): CommandActor {
	const env = createEnvLookup(source);
	const named = AGENT_VARIABLES.find(([variable]) => env.get(variable) !== undefined);
	if (named) return { actor: "agent", agent: named[1] };
	if (holocronEnv(source).get("ENVIRONMENT") === "agent") return { actor: "agent", agent: "unknown" };
	return { actor: "human" };
}
