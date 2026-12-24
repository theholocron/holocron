import { DEFAULT_THEME, type ThemePack } from "../themes";
import { EVERYDAY_THEMES } from "./everyday.theme";
import { HOLIDAY_THEMES } from "./holiday.theme";

export * from "./everyday.theme";
export * from "./holiday.theme";

/**
 * Every scheme there is: the default, the holiday schemes and the everyday ones, in that order. A consumer that wants
 * only the default imports from the package root and never loads these.
 */
export const ALL_THEME_PACKS: readonly ThemePack[] = [DEFAULT_THEME, ...HOLIDAY_THEMES, ...EVERYDAY_THEMES];
