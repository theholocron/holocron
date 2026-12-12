/**
 * The initials of a name: the first letter of its first and of its last word, in upper case.
 *
 * @param name - The full name.
 * @returns Two letters for a name of two words or more, one for a single word, and an empty string for no name.
 */
export function getInitials(name: string): string {
	const [firstWord = "", ...otherWords] = name.split(/\s+/).filter(Boolean);
	const lastWord = otherWords.at(-1) ?? "";

	return `${firstWord.charAt(0)}${lastWord.charAt(0)}`.toUpperCase();
}
