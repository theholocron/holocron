import { useState } from "react";

import { type DisplayNames, getDisplayNames, type RelatedNamesUser } from "./related-names.utils";

/**
 * Works out how to show a list of related people. See {@link getDisplayNames}, which it calls.
 *
 * @param users - The people to show.
 * @returns The count, how many are left out of the short form, the short form (two names) and every name.
 *
 * @example
 * ```ts
 * const { names, remaining } = useDisplayNames([
 *   { name: { first: "Alice", last: "Smith" } },
 *   { name: { first: "Bob", last: "Jones" } },
 *   { name: { first: "Cy", last: "Lee" } },
 * ]);
 * // names: "Alice Smith, Bob Jones", remaining: 1
 * ```
 */
export function useDisplayNames(users: RelatedNamesUser[]): DisplayNames {
	return getDisplayNames(users);
}

/**
 * The state of a line of related names: the short form until the reader asks for everyone.
 *
 * @param users - The people to show.
 * @returns `text` to show, the `toggleLabel` of the button (`null` when there is nobody left to show) and `toggle`.
 */
export function useRelatedNames(users: RelatedNamesUser[]) {
	const { remaining, names, fullNames } = useDisplayNames(users);
	const [showAll, setShowAll] = useState(false);
	const label = showAll ? "Show less" : `and ${remaining} more`;

	return {
		text: showAll ? fullNames.join(", ") : names,
		toggle: () => setShowAll((previous) => !previous),
		toggleLabel: remaining > 0 ? label : null,
	};
}
