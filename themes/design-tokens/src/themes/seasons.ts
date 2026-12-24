import type { SeasonalDate, ThemePack } from "./theme.type";

/**
 * Whether a day falls inside a window that repeats every year. A window that ends before it starts (December 15 to
 * January 5) wraps the new year.
 *
 * @param from - The first day of the window.
 * @param to - The last day of the window.
 * @param month - The month to test, 1 to 12.
 * @param day - The day of the month to test.
 * @returns `true` when the day is in the window, both ends included.
 */
export function isWithinSeasonalWindow(from: SeasonalDate, to: SeasonalDate, month: number, day: number): boolean {
	// A month and a day compare as one number, month * 100 + day.
	const fromValue = from.month * 100 + from.day;
	const toValue = to.month * 100 + to.day;
	const nowValue = month * 100 + day;
	if (fromValue <= toValue) {
		return nowValue >= fromValue && nowValue <= toValue;
	}
	return nowValue >= fromValue || nowValue <= toValue;
}

/**
 * The seasonal schemes in season on a date. Whether being in season makes a scheme free is the consumer's rule, not
 * the tokens'.
 *
 * @param packs - The schemes to look in.
 * @param now - The date to test, in the local time zone.
 * @returns The `seasonal` schemes with a window that covers `now`. A seasonal scheme without a full window is left out.
 */
export function getActiveSeasonalPacks(packs: readonly ThemePack[], now: Date): ThemePack[] {
	const month = now.getMonth() + 1;
	const day = now.getDate();
	return packs.filter((pack) => {
		if (pack.kind !== "seasonal" || !pack.activeFrom || !pack.activeTo) {
			return false;
		}
		return isWithinSeasonalWindow(pack.activeFrom, pack.activeTo, month, day);
	});
}
