// The spacing, radius and font-size scales (in pixels) the components were laid out with before they moved to Tamagui.

/** The names of the steps of every scale. */
export type ScaleStep = "lg" | "md" | "sm" | "xl" | "xs";

/** The gaps and paddings, in pixels. Each step has its literal type (`SPACE.md` is `16`), so a typed consumer can rely on the value. */
export const SPACE = { xs: 10, sm: 12, md: 16, lg: 20, xl: 32 } as const satisfies Readonly<Record<ScaleStep, number>>;

/** The corner radii, in pixels. */
export const RADIUS = { xs: 2, sm: 4, md: 8, lg: 16, xl: 32 } as const satisfies Readonly<Record<ScaleStep, number>>;

/** The font sizes, in pixels. */
export const FONT_SIZE = { xs: 12, sm: 14, md: 16, lg: 18, xl: 20 } as const satisfies Readonly<
	Record<ScaleStep, number>
>;
