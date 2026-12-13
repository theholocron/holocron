import type { IconBaseProps, IconProps, IconSet } from "../icon/icon.type";

/** A Tamagui token reference: `$` and the token's name (`$color10`, `$4`). */
export type TamaguiTokenRef = `$${string}`;

/** The props every Tamagui-aware icon adds to, or changes in, the plain icon's. */
export interface TamaguiIconTokenProps {
	/**
	 * The colour: a theme key as a token (`"$color10"`, resolved in the current theme, so it follows light and dark), or any CSS colour (`"red"`, `"#c00"`, `"var(--brand)"`). Defaults to the text colour around the icon.
	 */
	color?: TamaguiTokenRef | (string & {});
	/**
	 * The width and height: a size token (`"$4"`, resolved to its pixels), a number of pixels, or any CSS length (`"2em"`).
	 * Defaults to `1em`, the size of the text around it.
	 */
	size?: TamaguiTokenRef | number | (string & {});
}

/** The props of one icon's own Tamagui-aware component, as `makeTamaguiIcon` returns it. */
export type TamaguiIconBaseProps = Omit<IconBaseProps, "color" | "size"> & TamaguiIconTokenProps;

/** The props of {@link TamaguiIcon}: the icon `name` of the set `S`, with token `color` and `size`. */
export type TamaguiIconProps<S extends IconSet = IconSet> = S extends IconSet
	? Omit<IconProps<S>, "color" | "size"> & TamaguiIconTokenProps
	: never;
