/** The default width and height of an icon, in density-independent pixels (React Native has no `1em`). */
export const DEFAULT_SIZE = 24;

/** The accessibility props of an icon's `<Svg>`. */
export interface NativeIconAccessibility {
	accessibilityElementsHidden?: true;
	accessibilityLabel?: string;
	accessibilityRole?: "image";
	accessible: boolean;
	importantForAccessibility?: "no-hide-descendants";
}

/**
 * Decides how an icon is exposed to assistive technology. With a name (an `accessibilityLabel`, or a `title`) it is one
 * accessible image with that name; with none it is decoration and is hidden on iOS and on Android.
 */
export function nativeIconAccessibility(
	title: string | undefined,
	accessibilityLabel: string | undefined
): NativeIconAccessibility {
	const label = accessibilityLabel || title;

	if (label) {
		return { accessibilityLabel: label, accessibilityRole: "image", accessible: true };
	}

	return { accessibilityElementsHidden: true, accessible: false, importantForAccessibility: "no-hide-descendants" };
}
