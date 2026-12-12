// The spacing, radius and font-size scales (in pixels) the components were laid out with before they moved to Tamagui.

/** The names of the steps of every scale. */
export type ScaleStep = "lg" | "md" | "sm" | "xl" | "xs";

/** The gaps and paddings, in pixels. Each step has its literal type (`SPACE.md` is `16`), so a typed consumer can rely on the value. */
export const SPACE = {
	/** The extra small step: 10 pixels. */
	xs: 10,
	/** The small step: 12 pixels. */
	sm: 12,
	/** The medium step: 16 pixels. */
	md: 16,
	/** The large step: 20 pixels. */
	lg: 20,
	/** The extra large step: 32 pixels. */
	xl: 32,
} as const satisfies Readonly<Record<ScaleStep, number>>;

/** The corner radii, in pixels. */
export const RADIUS = {
	/** The extra small step: 2 pixels. */
	xs: 2,
	/** The small step: 4 pixels. */
	sm: 4,
	/** The medium step: 8 pixels. */
	md: 8,
	/** The large step: 16 pixels. */
	lg: 16,
	/** The extra large step: 32 pixels. */
	xl: 32,
} as const satisfies Readonly<Record<ScaleStep, number>>;

/** The font sizes, in pixels. */
export const FONT_SIZE = {
	/** The extra small step: 12 pixels. */
	xs: 12,
	/** The small step: 14 pixels. */
	sm: 14,
	/** The medium step: 16 pixels. */
	md: 16,
	/** The large step: 18 pixels. */
	lg: 18,
	/** The extra large step: 20 pixels. */
	xl: 20,
} as const satisfies Readonly<Record<ScaleStep, number>>;
