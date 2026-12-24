import { DEFAULT_THEME } from "./default.theme";
import type { ThemePack } from "./theme.type";

export * from "./color";
export * from "./default.theme";
export * from "./define";
export * from "./generate";
export * from "./seasons";
export type * from "./theme.type";

/** The identifier of the colour scheme used when none is chosen. */
export const DEFAULT_THEME_ID = DEFAULT_THEME.id;

/**
 * Every colour scheme there is. To add one, write `<name>.theme.ts` beside `default.theme.ts` and list it here.
 */
export const THEME_PACKS: readonly ThemePack[] = [DEFAULT_THEME];

/**
 * Finds a colour scheme by its identifier.
 *
 * @param id - The identifier of the scheme.
 * @param packs - The schemes to look in. Defaults to {@link THEME_PACKS}.
 * @returns The scheme, or `undefined` when there is none with that identifier.
 */
export function getThemePack(id: string, packs: readonly ThemePack[] = THEME_PACKS): ThemePack | undefined {
	return packs.find((pack) => pack.id === id);
}
