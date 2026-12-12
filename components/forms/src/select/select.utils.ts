/** The value of the "+ Create" option; an option with this exact text cannot be picked. */
export const CREATE_VALUE = "$create";

/**
 * The options to list for what is typed: all of them while the text is exactly one of them (so picking again is easy),
 * otherwise those that contain it, ignoring case and outer spaces.
 *
 * @param options - Every option.
 * @param search - The typed text.
 * @returns The matching options.
 */
export function filterOptions(options: string[], search: string): string[] {
	if (options.includes(search)) {
		return options;
	}

	const needle = search.toLowerCase().trim();

	return options.filter((option) => option.toLowerCase().includes(needle));
}

/**
 * Whether to offer to create what is typed: it is not blank and not already an option.
 *
 * @param options - Every option.
 * @param search - The typed text.
 */
export function canOfferCreate(options: string[], search: string): boolean {
	return search.trim().length > 0 && !options.includes(search);
}
