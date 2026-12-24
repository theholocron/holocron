import { randomSeed, type ThemePack } from "@theholocron/design-tokens";
import { useState } from "react";

import type { ThemeMode, ThemePrefs } from "../theme-prefs/theme-prefs.type";
import { seedSelection, toggleSaved } from "../theme-prefs/theme-prefs.utils";
import { type PickerSections, pickerSections } from "./theme-picker.utils";

/** The options of {@link useThemePicker}. */
export interface UseThemePickerOptions {
	/** Whether the current selection may be saved: a room left among the saved themes. */
	canSave: boolean;
	/** The schemes in season now. */
	inSeason: readonly ThemePack[];
	/** Called with the new preferences when the mode or the selection changes. */
	onChange: (prefs: ThemePrefs) => void;
	/** Called with the new preferences when the current selection is saved or unsaved. */
	onSave: (prefs: ThemePrefs) => void;
	/** The schemes the app offers. */
	packs: readonly ThemePack[];
	/** The current choice. */
	prefs: ThemePrefs;
}

/** What {@link useThemePicker} gives the picker to draw. */
export interface ThemePickerState {
	/** Whether the Save button is off: the selection is not saved and there is no room. */
	saveDisabled: boolean;
	/** Whether the current selection is saved. */
	isSaved: boolean;
	/** Whether the panel is open. */
	open: boolean;
	/** Picks a mode. */
	pickMode: (mode: ThemeMode) => void;
	/** Picks a scheme. */
	pick: (selection: string) => void;
	/** Picks a new scheme from a fresh seed. */
	shuffle: () => void;
	/** The rows. */
	sections: PickerSections;
	/** Saves the current selection, or unsaves it. */
	toggleSave: () => void;
	/** Opens or closes the panel. */
	toggleOpen: () => void;
}

/**
 * The state and the actions of a `ThemePicker`.
 *
 * @param options - See {@link UseThemePickerOptions}.
 * @returns See {@link ThemePickerState}.
 */
export function useThemePicker(options: UseThemePickerOptions): ThemePickerState {
	const { canSave, inSeason, onChange, onSave, packs, prefs } = options;
	const [open, setOpen] = useState(false);
	const isSaved = prefs.saved.includes(prefs.selection);

	return {
		isSaved,
		open,
		pick: (selection) => onChange({ ...prefs, selection }),
		pickMode: (mode) => onChange({ ...prefs, mode }),
		saveDisabled: !isSaved && !canSave,
		sections: pickerSections(packs, prefs, inSeason),
		shuffle: () => onChange({ ...prefs, selection: seedSelection(randomSeed()) }),
		toggleOpen: () => setOpen((value) => !value),
		toggleSave: () => onSave(toggleSaved(prefs, prefs.selection)),
	};
}
