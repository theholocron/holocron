import { getTokens, getVariableValue, useTheme } from "tamagui";

import type { TamaguiIconTokenProps } from "./tamagui-icon.type";
import { type ResolvedIconTokens, resolveIconTokens } from "./tamagui-icon.utils";

/** The pixels of a size token, or `undefined` when the config has no such token. */
const sizeOf = (name: string): unknown => {
	const token = (getTokens().size as Record<string, unknown>)[name];

	return token === undefined ? undefined : getVariableValue(token);
};

/**
 * Resolves an icon's `color` and `size` tokens in the current Tamagui theme. It reads the theme through `useTheme`, so the
 * icon renders again when the theme changes (light to dark). Needs a `TamaguiProvider` above it.
 *
 * @param props - The `color` and `size` as the icon was given them.
 */
export const useTamaguiIconProps = (props: TamaguiIconTokenProps): ResolvedIconTokens => {
	const theme = useTheme();

	return resolveIconTokens(props, {
		color: (name) => {
			const value = (theme[name as never] as { val?: unknown } | undefined)?.val;

			return typeof value === "string" ? value : undefined;
		},
		size: (name) => {
			const value = sizeOf(name);

			return typeof value === "number" ? value : undefined;
		},
	});
};
