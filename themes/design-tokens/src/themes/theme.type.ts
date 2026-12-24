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

/** The kinds of scheme: the default, one tied to a time of year (`seasonal`) and any other (`custom`). */
export type ThemePackKind = "custom" | "default" | "seasonal";

/** A day of the year without a year: the window of a seasonal scheme recurs annually. */
export interface SeasonalDate {
	/** The month, 1 to 12. */
	month: number;
	/** The day of the month, 1 to 31. */
	day: number;
}

/** The fields of a scheme that describe it rather than colour it. All are optional, so a scheme without them is unchanged. */
export interface ThemePackMeta {
	/** The kind of scheme. A scheme with no kind is treated as `custom`. */
	kind?: ThemePackKind;
	/** The first day a `seasonal` scheme is in season, every year. */
	activeFrom?: SeasonalDate;
	/** The last day a `seasonal` scheme is in season, every year. A window that ends before it starts wraps the new year. */
	activeTo?: SeasonalDate;
	/** Whether the scheme is for a paid tier. What that means (and what it costs) is the consumer's rule. */
	isPaid?: boolean;
}

/** A named colour scheme with a light and a dark palette. */
export interface ThemePack extends ThemePackMeta {
	/** A stable identifier. It is stored in cookies and accounts, so it never changes once shipped. */
	id: string;
	/** The name shown to a person. */
	name: string;
	/** The light palette. */
	light: ThemePalette;
	/** The dark palette. */
	dark: ThemePalette;
}

/** The three colours a scheme may leave out of its palette: `definePack` derives them. */
export type DerivedThemeColor = "contrast" | "danger" | "success";

/** A palette as written by hand: the seven core colours, and optionally the three derived ones. */
export type ThemePaletteInput = Omit<ThemePalette, DerivedThemeColor> & Partial<Pick<ThemePalette, DerivedThemeColor>>;

/** A scheme as written by hand: pass it to `definePack` for a full {@link ThemePack}. */
export interface ThemePackInput extends ThemePackMeta {
	/** A stable identifier. */
	id: string;
	/** The name shown to a person. */
	name: string;
	/** The light palette. */
	light: ThemePaletteInput;
	/** The dark palette. */
	dark: ThemePaletteInput;
}
