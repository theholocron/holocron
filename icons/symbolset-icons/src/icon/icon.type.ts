import type { SVGProps } from "react";

/**
 * The icon sets that are loaded, by id, each with the union of its icon names.
 *
 * It starts empty. Importing a set's entry (`@theholocron/symbolset-icons/standard`) adds that set here through a
 * module augmentation, so `<Icon set name>` accepts only the names of sets the application loads and the types of the
 * other sets never reach it.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- an empty interface is what a module augmentation extends
export interface IconSets {}

/** The id of a loaded set (`"standard"`). */
export type IconSet = keyof IconSets;

/** The name of an icon in the set `S`. */
export type IconName<S extends IconSet = IconSet> = IconSets[S];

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
