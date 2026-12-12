/** A person related to someone, by first and last name. */
export interface RelatedNamesUser {
	/** The person's name. */
	name: {
		/** The given name. */
		first: string;
		/** May be empty; a missing last name never makes the names count as different. */
		last: string;
	};
}

/** What {@link getDisplayNames} works out for a list of people. */
export interface DisplayNames {
	/** How many people there are. */
	count: number;
	/** How many people the short `names` string leaves out (everyone after the first two). */
	remaining: number;
	/** The first two names, joined with a comma. */
	names: string;
	/** Every person's name. */
	fullNames: string[];
}

/**
 * Works out how to show a list of related people: only first names when everyone shares a last name (a person with no
 * last name counts as sharing it), full names otherwise.
 *
 * @param users - The people to show.
 * @returns The count, how many are left out of the short form, the short form (two names) and every name.
 */
export function getDisplayNames(users: RelatedNamesUser[]): DisplayNames {
	const firstLastName = users[0]?.name.last ?? "";
	const hasSameLastName = users.every((user) => !user.name.last || user.name.last === firstLastName);

	const fullNames = users.map((user) =>
		hasSameLastName ? user.name.first : `${user.name.first} ${user.name.last}`.trim()
	);

	return {
		count: users.length,
		fullNames,
		names: fullNames.slice(0, 2).join(", "),
		remaining: Math.max(users.length - 2, 0),
	};
}
