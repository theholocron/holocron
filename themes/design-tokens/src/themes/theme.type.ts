/** The colours of one scheme (light or dark), as CSS colour strings. */
export interface ThemePalette {
	/** The page and surface colour. */
	background: string;
	/** The text colour on `background`. */
	foreground: string;
	/** The brand colour: filled controls and links. */
	primary: string;
	/** A calmer partner of `primary`. */
	secondary: string;
	/** A highlight colour. */
	accent: string;
	/** A subdued surface, such as a hover or a disabled fill. */
	muted: string;
	/** The colour of borders and dividers. */
	border: string;
	/** The text colour on `primary`, `success` and `danger` fills. */
	contrast: string;
	/** The colour of a confirmed action. */
	success: string;
	/** The colour of a destructive action or an error. */
	danger: string;
}

/** The names of the keys of {@link ThemePalette}. */
export type ThemeColor = keyof ThemePalette;

/** A named colour scheme with a light and a dark palette. */
export interface ThemePack {
	/** A stable identifier. */
	id: string;
	/** The name shown to a person. */
	name: string;
	/** The light palette. */
	light: ThemePalette;
	/** The dark palette. */
	dark: ThemePalette;
}
