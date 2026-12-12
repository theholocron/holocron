import * as str from "@theholocron/string-utils";

/**
 * The line above the name in a greeting: the greeting word and the part of the day, in title case.
 *
 * @param what - The greeting word, such as `"good"`.
 * @param when - The part of the day, such as `"evening"`.
 * @returns The two words, for example `"Good Evening"`.
 */
export function formatGreeting(what: string, when: string): string {
	return `${str.toTitleCase(what)} ${str.toTitleCase(when)}`;
}
