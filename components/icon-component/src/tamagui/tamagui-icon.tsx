import type { ComponentType } from "react";

import { Icon } from "../icon/icon";
import type { IconSet } from "../icon/icon.type";
import type { TamaguiIconProps } from "./tamagui-icon.type";
import { useTamaguiIconProps } from "./use-tamagui-icon-props";

// `Icon`'s props name the sets an application loads, and there are none in this package's own build, so they are widened here.
const PlainIcon = Icon as unknown as ComponentType<Record<string, unknown>>;

/**
 * {@link Icon} with Tamagui tokens: `color` takes a theme key (`"$color10"`) and `size` a size token (`"$4"`), both resolved
 * in the current theme. A plain CSS colour, a number of pixels and a CSS length pass through as they do for `<Icon>`; every
 * other prop (`set`, `name`, `spriteUrl`, `title`, ...) is `<Icon>`'s. Needs a `TamaguiProvider` above it.
 *
 * Accessibility: as for `<Icon>`, the icon is `aria-hidden` unless `title`, `aria-label` or `aria-labelledby` names it.
 *
 * @example
 * ```tsx
 * <TamaguiIcon set="standard" name="check" color="$color10" size="$4" title="Saved" />;
 * ```
 */
export function TamaguiIcon<S extends IconSet>(props: TamaguiIconProps<S>) {
	const { color, size, ...rest } = props;
	const resolved = useTamaguiIconProps({ color, size });

	return <PlainIcon {...rest} {...resolved} />;
}
