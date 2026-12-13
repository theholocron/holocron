import type { JSX } from "react";

import { makeIcon } from "../icon/make-icon";
import type { TamaguiIconBaseProps } from "./tamagui-icon.type";
import { useTamaguiIconProps } from "./use-tamagui-icon-props";

/** One icon's own Tamagui-aware component, as `makeTamaguiIcon` returns it. */
export type TamaguiIconComponent = {
	(props: TamaguiIconBaseProps): JSX.Element;
	/** The name the dev tools show: `TamaguiIcon(<icon name>)`. */
	displayName: string;
};

/**
 * The twin of `makeIcon` for Tamagui: makes the component of one icon, drawn from its outline, whose `color` and `size` take
 * tokens (`color="$color10" size="$4"`). It draws through the component `makeIcon` makes, so the SVG is the same. Needs a
 * `TamaguiProvider` above it.
 *
 * @param name - The icon's name, for the component's display name.
 * @param d - The outline, in the 2048 square.
 */
export function makeTamaguiIcon(name: string, d: string): TamaguiIconComponent {
	const Plain = makeIcon(name, d);
	const component = (props: TamaguiIconBaseProps) => {
		const { color, size, ...rest } = props;
		const resolved = useTamaguiIconProps({ color, size });

		return <Plain {...rest} {...resolved} />;
	};

	component.displayName = `TamaguiIcon(${name})`;

	return component;
}
