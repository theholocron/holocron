import { resolveTaskName } from "@theholocron/astromech";

import type { TaskEntry } from "../compose.type.js";

/**
 * The key a task entry merges under. A name that stands for a flat id (the id itself, or its script spelling
 * `deploy:preview`) keys by that id, so the entry overrides the preset's instead of sitting next to it; a name that
 * stands for none (a suite, an unknown name) keys by itself.
 */
export function taskName(e: TaskEntry): string {
	const name = typeof e === "string" ? e : e.name;
	return resolveTaskName(name) ?? name;
}
