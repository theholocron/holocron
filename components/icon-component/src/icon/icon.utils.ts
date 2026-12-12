import { symbolId } from "@theholocron/symbolset-icons";

/** What decides how an icon is exposed to assistive technology. */
export interface IconNameSources {
	/** The `title` prop. */
	title: string | undefined;
	/** The `aria-label` prop. */
	ariaLabel: string | undefined;
	/** The `aria-labelledby` prop. */
	ariaLabelledBy: string | undefined;
	/** The id the `<title>` element gets. */
	titleId: string;
}

/** The accessibility attributes of an icon's `<svg>`. */
export interface IconAccessibility {
	"aria-hidden"?: true;
	"aria-labelledby"?: string;
	role?: "img";
}

/**
 * The `href` of the `<use>` that draws an icon: a fragment (`#ss-standard-check`) for a sprite inlined in the page,
 * or the sprite file's URL plus the fragment for an external one.
 *
 * @example
 * ```ts
 * iconHref("standard", "check"); // "#ss-standard-check"
 * iconHref("standard", "check", "/sprites/standard.svg"); // "/sprites/standard.svg#ss-standard-check"
 * ```
 */
export function iconHref(set: string, name: string, spriteUrl?: string): string {
	return `${spriteUrl ?? ""}#${symbolId(set, name)}`;
}

/**
 * Decides how an icon is exposed to assistive technology. With a name (a `title`, an `aria-label` or an
 * `aria-labelledby`) it is an image with that name; with none it is decoration and is hidden.
 */
export function iconAccessibility(sources: IconNameSources): IconAccessibility {
	const { title, ariaLabel, ariaLabelledBy, titleId } = sources;

	if (title) {
		return { "aria-labelledby": ariaLabelledBy ?? titleId, role: "img" };
	}

	if (ariaLabel || ariaLabelledBy) {
		return { role: "img" };
	}

	return { "aria-hidden": true };
}
