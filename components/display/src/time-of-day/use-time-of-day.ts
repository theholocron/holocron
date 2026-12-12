import { getTimeOfDay } from "@theholocron/date-time-utils";

/**
 * The part of the day (`"morning"`, `"afternoon"` or `"evening"`) for a date.
 *
 * @param date - The moment to look at; the current time when it is omitted or not a valid date.
 * @returns The part of the day for the local hour of `date`.
 *
 * @example
 * ```tsx
 * const timeOfDay = useGetTimeOfDay(new Date("2024-01-01T20:00:00")); // "evening"
 * ```
 */
export function useGetTimeOfDay(date?: Date) {
	return getTimeOfDay(date);
}
