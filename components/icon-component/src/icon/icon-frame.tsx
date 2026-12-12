import { CANVAS } from "@theholocron/symbolset-icons";
import type { ReactNode } from "react";

import type { IconBaseProps } from "./icon.type";
import { useIconAccessibility } from "./use-icon-accessibility";

/** The props of {@link IconFrame}. */
export interface IconFrameProps extends IconBaseProps {
	/** What the frame draws: a `<use>` or a `<path>`. */
	children: ReactNode;
}

/**
 * The `<svg>` every icon is drawn in: sized, coloured by `currentColor`, and hidden from assistive technology unless it
 * has a name. Any other prop reaches the `<svg>`.
 *
 * Accessibility: an icon with a `title`, an `aria-label` or an `aria-labelledby` is an image with that name; any other is
 * `aria-hidden`. Never rely on an unnamed icon to carry meaning.
 */
export function IconFrame(props: IconFrameProps) {
	const { children, size = "1em", title, ...rest } = props;
	const { attributes, titleId } = useIconAccessibility(title, rest["aria-label"], rest["aria-labelledby"]);

	return (
		<svg
			fill="currentColor"
			focusable="false"
			height={size}
			viewBox={`0 0 ${CANVAS} ${CANVAS}`}
			width={size}
			xmlns="http://www.w3.org/2000/svg"
			{...attributes}
			{...rest}
		>
			{title ? <title id={titleId}>{title}</title> : null}
			{children}
		</svg>
	);
}
