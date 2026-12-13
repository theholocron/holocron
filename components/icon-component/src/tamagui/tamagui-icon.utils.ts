import type { TamaguiIconTokenProps } from "./tamagui-icon.type";

/** What {@link resolveIconTokens} needs from Tamagui: the current theme's colours and the size tokens. */
export interface IconTokenSource {
	/** The value of a theme key (`color10`), or `undefined` when there is none. */
	color: (name: string) => string | undefined;
	/** The pixels of a size token (`4`), or `undefined` when there is none. */
	size: (name: string) => number | undefined;
}

/** The `color` and `size` an SVG takes once the tokens are resolved. */
export interface ResolvedIconTokens {
	/** A colour the SVG understands, or `undefined` for the text colour. */
	color: string | undefined;
	/** A number of pixels or a CSS length, or `undefined` for `1em`. */
	size: number | string | undefined;
}

/** The name of a token reference, without its `$`, or `undefined` when the value is no reference. */
const tokenName = (value: unknown): string | undefined =>
	typeof value === "string" && value.startsWith("$") && value.length > 1 ? value.slice(1) : undefined;

/**
 * Turns the `color` and `size` of an icon, which may be Tamagui tokens, into what an SVG takes. A token that is not in the
 * theme or the config resolves to `undefined` (the icon keeps the text colour and the `1em` size) rather than a broken value.
 *
 * @param props - The `color` and `size` as written.
 * @param source - Where the tokens are looked up.
 */
export const resolveIconTokens = (props: TamaguiIconTokenProps, source: IconTokenSource): ResolvedIconTokens => {
	const colorName = tokenName(props.color);
	const sizeName = tokenName(props.size);

	return {
		color: colorName === undefined ? props.color : source.color(colorName),
		size: sizeName === undefined ? props.size : source.size(sizeName),
	};
};
