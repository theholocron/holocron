import { KNOWN_TASKS } from "@theholocron/astromech";
import type { CheckRow } from "@theholocron/kyber/ui";

import { problemRow } from "./problem-row.js";

/**
 * The `tasks` row: a `tasks:` entry in the config that is not a flat task id (an old dotted name such as
 * `verification.unitTests`, a misspelling) is a problem, and the problem line says so.
 */
export function tasksRow(names: readonly string[]): CheckRow {
	const problems = names.filter((name) => !KNOWN_TASKS.has(name)).map((name) => `${name}: not a task id`);
	return problemRow("tasks", "tasks use flat ids", problems, `${names.length} of ${names.length} use flat ids`);
}
