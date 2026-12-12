import type { IconName, IconSet } from "@theholocron/symbolset-icons";
import type { SVGProps } from "react";

export type { IconName, IconSet, IconSets } from "@theholocron/symbolset-icons";

/** The props every icon takes, whether it is the `<Icon>` component or one icon's own component. */
export interface IconBaseProps extends Omit<
	SVGProps<SVGSVGElement>,
	"children" | "height" | "ref" | "title" | "width"
> {
	/** The width and height: a number is pixels, a string is any CSS length. Defaults to `1em`, the size of the text around it. */
	size?: number | string;
	/**
	 * A name for the icon. Set it when the icon carries meaning on its own: it becomes the SVG's `<title>` and its
	 * accessible name. Without it (and without `aria-label`) the icon is hidden from assistive technology.
	 */
	title?: string;
}

/** The props of the icon `name` of the set `S`. */
export type IconProps<S extends IconSet = IconSet> = S extends IconSet
	? IconBaseProps & {
			/** The name of the icon. */
			name: IconName<S>;
			/** The set the icon is in. */
			set: S;
			/**
			 * Where the set's sprite file is served from (`/sprites/standard.svg`). Leave it out when the page holds the
			 * sprite inline (`<SpriteSheet>`); an external sprite must be on the same origin as the page.
			 */
			spriteUrl?: string;
		}
	: never;
