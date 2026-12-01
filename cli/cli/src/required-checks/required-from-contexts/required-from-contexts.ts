import type { SourceRequiredChecks } from "../../plugin/index.js";

/** What GitHub puts between a caller job's name and the called job's name in a check run's name. */
const SEPARATOR = " / ";

/** Contexts to `{ expected, statuses }`: the part before ` / ` is a check id, a context without one is a status. */
export function requiredFromContexts(contexts: readonly string[]): SourceRequiredChecks {
	const expected = new Set<string>();
	const statuses = new Set<string>();
	for (const context of contexts) {
		const at = context.indexOf(SEPARATOR);
		if (at === -1) statuses.add(context);
		else expected.add(context.slice(0, at));
	}
	return { expected: [...expected], statuses: [...statuses] };
}
