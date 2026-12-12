import type { JSX } from "react";

import type { IconBaseProps } from "./icon.type";
import { IconFrame } from "./icon-frame";

/** One icon's own component, as `makeIcon` returns it. */
export type IconComponent = {
	(props: IconBaseProps): JSX.Element;
	/** The name the dev tools show: `Icon(<icon name>)`. */
	displayName: string;
};

/**
 * Makes the component of one icon, which draws its outline itself (`<svg><path d /></svg>`) and needs no sprite on the page.
 * The generated sets call it once per icon; import the icon by name to ship only the icons you use.
 *
 * @param name - The icon's name, for the component's display name.
 * @param d - The outline, in the 2048 square.
 */
export function makeIcon(name: string, d: string): IconComponent {
	const component = (props: IconBaseProps) => (
		<IconFrame {...props}>
			<path d={d} />
		</IconFrame>
	);

	component.displayName = `Icon(${name})`;

	return component;
}
