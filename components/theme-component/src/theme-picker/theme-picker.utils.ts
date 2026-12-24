import { DEFAULT_THEME_ID, type ThemePack } from "@theholocron/design-tokens";

import type { ThemePrefs } from "../theme-prefs/theme-prefs.type";
import { isSeedSelection } from "../theme-prefs/theme-prefs.utils";

/** One row of the picker: a selection and what to call it. */
export interface PickerRow {
	/** What the row says. */
	label: string;
	/** The selection the row picks: a scheme identifier, or a seed. */
	selection: string;
}

/** The rows of the picker, in the groups it draws them in. */
export interface PickerSections {
	/** The default scheme. */
	defaults: PickerRow;
	/** The schemes in season, always offered. */
	inSeason: PickerRow[];
	/** A generated scheme that is chosen but not saved yet, so it would be lost on the next change. */
	unsavedShuffle?: PickerRow;
	/** The schemes the person saved, other than the default and the ones in season. */
	saved: PickerRow[];
	/** Every other scheme. */
	more: PickerRow[];
}

/**
 * Sorts the schemes into the groups the picker shows.
 *
 * @param packs - The schemes the app offers.
 * @param prefs - The current choice.
 * @param inSeason - The schemes the app says are in season now.
 * @returns The groups of rows.
 */
export function pickerSections(
	packs: readonly ThemePack[],
	prefs: ThemePrefs,
	inSeason: readonly ThemePack[]
): PickerSections {
	const seasonIds = new Set(inSeason.map((pack) => pack.id));
	const nameOf = (selection: string) =>
		isSeedSelection(selection) ? "Shuffled" : (packs.find((pack) => pack.id === selection)?.name ?? selection);
	const savedOnly = prefs.saved.filter((selection) => !seasonIds.has(selection) && selection !== DEFAULT_THEME_ID);
	const shown = new Set([DEFAULT_THEME_ID, ...seasonIds, ...savedOnly]);
	const unsaved = isSeedSelection(prefs.selection) && !prefs.saved.includes(prefs.selection);

	return {
		defaults: { label: nameOf(DEFAULT_THEME_ID), selection: DEFAULT_THEME_ID },
		inSeason: inSeason.map((pack) => ({ label: pack.name, selection: pack.id })),
		unsavedShuffle: unsaved ? { label: "Shuffled", selection: prefs.selection } : undefined,
		saved: savedOnly.map((selection) => ({ label: nameOf(selection), selection })),
		more: packs.filter((pack) => !shown.has(pack.id)).map((pack) => ({ label: pack.name, selection: pack.id })),
	};
}

/** The modes the picker offers, in order. */
export const PICKER_MODES = [
	{ label: "Light", value: "light" },
	{ label: "Dark", value: "dark" },
	{ label: "System", value: "system" },
] as const;
