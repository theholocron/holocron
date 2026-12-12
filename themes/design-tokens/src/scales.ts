// The spacing, radius and font-size scales (in pixels) the components were laid out with before they moved to Tamagui.

/** The names of the steps of every scale. */
export type ScaleStep = "lg" | "md" | "sm" | "xl" | "xs";

/** The gaps and paddings, in pixels. */
export const SPACE: Readonly<Record<ScaleStep, number>> = { xs: 10, sm: 12, md: 16, lg: 20, xl: 32 };

/** The corner radii, in pixels. */
export const RADIUS: Readonly<Record<ScaleStep, number>> = { xs: 2, sm: 4, md: 8, lg: 16, xl: 32 };

/** The font sizes, in pixels. */
export const FONT_SIZE: Readonly<Record<ScaleStep, number>> = { xs: 12, sm: 14, md: 16, lg: 18, xl: 20 };
