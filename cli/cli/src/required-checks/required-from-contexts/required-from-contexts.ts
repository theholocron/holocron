import type { SourceRequiredChecks } from "../../plugin/index.js";

/** What GitHub puts between a caller job's name and the called job's name in a check run's name. */
const SEPARATOR = " / ";

/**
 * Turns required status-check contexts (a ruleset's `requiredChecks`, or `requiredChecks()` from astromech) into the
 * `{ expected, statuses }` form the aggregate and `requiredChecksVerdict()` read.
 *
 * A context with ` / ` in it names a check run (`test:unit / Conclusion`): its id is the part before the first ` / `,
 * and `evaluateAggregate()` matches any run named `<id> / ...`, which is how `aggregateChecks()` derives `expected`
 * from the same contexts. A context with none (`codecov/patch`, `codecov/patch/documentation`) is a `statuses` entry:
 * the verdict then accepts a check run named like it, else a commit status of that context. Order is kept and
 * duplicates dropped (two contexts of one caller are one id).
 */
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
