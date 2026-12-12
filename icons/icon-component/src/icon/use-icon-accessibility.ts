import { useId } from "react";

import { type IconAccessibility, iconAccessibility } from "./icon.utils";

/** What {@link useIconAccessibility} returns. */
export interface UseIconAccessibility {
	/** The id for the `<title>` element. */
	titleId: string;
	/** The attributes for the `<svg>`. */
	attributes: IconAccessibility;
}

/**
 * The id of an icon's `<title>` (stable across server and client rendering) and the attributes that expose the icon to
 * assistive technology, or hide it.
 */
export function useIconAccessibility(
	title: string | undefined,
	ariaLabel: string | undefined,
	ariaLabelledBy: string | undefined
): UseIconAccessibility {
	const titleId = useId();

	return { attributes: iconAccessibility({ ariaLabel, ariaLabelledBy, title, titleId }), titleId };
}
