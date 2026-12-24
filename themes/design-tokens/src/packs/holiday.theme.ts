import { definePack, type ThemePack } from "../themes";

// Seasonal packs. Each is active for an annually recurring window (see `getActiveSeasonalPacks`); ids are stored in
// user preferences, so they never change once shipped.
//
// Windows are month/day only and recur every year, so a holiday whose date moves (Lunar New Year, Mardi Gras, Easter,
// Diwali, Thanksgiving) gets a fixed window wide enough to cover every year it can fall on. Holidays that follow a
// lunar calendar and drift through the whole year (Hanukkah, Eid, Ramadan) are not packs: Hanukkah sits inside the
// Winter Holidays window, and the others would be wrong most years. Overlaps are fine; each in-season pack is free.

/** The Winter Holidays holiday scheme, in season from its window each year. */
export const WINTER_HOLIDAYS_THEME: ThemePack = definePack({
	id: "winter-holidays",
	name: "Winter Holidays",
	kind: "seasonal",
	isPaid: false,
	activeFrom: { month: 12, day: 1 },
	activeTo: { month: 1, day: 6 },
	light: {
		background: "#F6F9F5",
		foreground: "#17301F",
		primary: "#1F6B3A",
		secondary: "#B3262D",
		accent: "#D8353C",
		muted: "#E6EFE5",
		border: "#17301F",
	},
	dark: {
		background: "#0F1E15",
		foreground: "#EAF3EA",
		primary: "#7CCB95",
		secondary: "#E0636A",
		accent: "#EF5A62",
		muted: "#1B3226",
		border: "#EAF3EA",
	},
});

/** The Valentine's holiday scheme, in season from its window each year. */
export const VALENTINES_THEME: ThemePack = definePack({
	id: "valentines",
	name: "Valentine's",
	kind: "seasonal",
	isPaid: false,
	activeFrom: { month: 2, day: 1 },
	activeTo: { month: 2, day: 15 },
	light: {
		background: "#FFF5F7",
		foreground: "#3A1420",
		primary: "#B0204B",
		secondary: "#E56B8A",
		accent: "#E8456F",
		muted: "#FBE3E9",
		border: "#3A1420",
	},
	dark: {
		background: "#220C14",
		foreground: "#FBE8ED",
		primary: "#F27A9A",
		secondary: "#D4607F",
		accent: "#F0587F",
		muted: "#38161F",
		border: "#FBE8ED",
	},
});

/** The Halloween holiday scheme, in season from its window each year. */
export const HALLOWEEN_THEME: ThemePack = definePack({
	id: "halloween",
	name: "Halloween",
	kind: "seasonal",
	isPaid: false,
	activeFrom: { month: 10, day: 10 },
	activeTo: { month: 11, day: 1 },
	light: {
		background: "#FFF6EB",
		foreground: "#2A1636",
		primary: "#6A2C91",
		secondary: "#D96A0B",
		accent: "#F07F13",
		muted: "#FBE5CE",
		border: "#2A1636",
	},
	dark: {
		background: "#140A1C",
		foreground: "#F6E9D8",
		primary: "#B88AE0",
		secondary: "#F08A24",
		accent: "#FF8F1F",
		muted: "#25132F",
		border: "#F6E9D8",
	},
});

/** The Fireworks holiday scheme, in season from its window each year. */
export const INDEPENDENCE_THEME: ThemePack = definePack({
	id: "independence",
	name: "Fireworks",
	kind: "seasonal",
	isPaid: false,
	activeFrom: { month: 6, day: 28 },
	activeTo: { month: 7, day: 5 },
	light: {
		background: "#F7F8FC",
		foreground: "#121A3A",
		primary: "#1D3C9C",
		secondary: "#C8283B",
		accent: "#D9304A",
		muted: "#E4E8F5",
		border: "#121A3A",
	},
	dark: {
		background: "#0B1130",
		foreground: "#EEF1FB",
		primary: "#8EA6F5",
		secondary: "#E5596B",
		accent: "#F0546A",
		muted: "#16204D",
		border: "#EEF1FB",
	},
});

/** The New Year holiday scheme, in season from its window each year. */
export const NEW_YEAR_THEME: ThemePack = definePack({
	id: "new-year",
	name: "New Year",
	kind: "seasonal",
	isPaid: false,
	activeFrom: { month: 12, day: 28 },
	activeTo: { month: 1, day: 2 },
	light: {
		background: "#FBF8EE",
		foreground: "#1E1A2E",
		primary: "#7A5C00",
		secondary: "#3A3F8F",
		accent: "#C9A227",
		muted: "#F1EBD3",
		border: "#1E1A2E",
	},
	dark: {
		background: "#0E0E1A",
		foreground: "#F4F0DC",
		primary: "#E6C65C",
		secondary: "#8E96E8",
		accent: "#F2CF5A",
		muted: "#1C1B30",
		border: "#F4F0DC",
	},
});

/** The Lunar New Year holiday scheme, in season from its window each year. */
export const LUNAR_NEW_YEAR_THEME: ThemePack = definePack({
	id: "lunar-new-year",
	name: "Lunar New Year",
	kind: "seasonal",
	isPaid: false,
	activeFrom: { month: 1, day: 21 },
	activeTo: { month: 2, day: 20 },
	light: {
		background: "#FFF6F0",
		foreground: "#3B0D0D",
		primary: "#B3141B",
		secondary: "#8A5A00",
		accent: "#D4A017",
		muted: "#FBE2D3",
		border: "#3B0D0D",
	},
	dark: {
		background: "#240808",
		foreground: "#FCEBDD",
		primary: "#F26B6B",
		secondary: "#E3B341",
		accent: "#F5C542",
		muted: "#3B1212",
		border: "#FCEBDD",
	},
});

// The month's name; the language check reads "Black" as a possible profanity. <!--alex ignore black-->
/** The Black History Month holiday scheme, in season from its window each year. */
export const BLACK_HISTORY_THEME: ThemePack = definePack({
	id: "black-history",
	name: "Black History Month",
	kind: "seasonal",
	isPaid: false,
	activeFrom: { month: 2, day: 1 },
	activeTo: { month: 2, day: 28 },
	light: {
		background: "#FAF6EE",
		foreground: "#1C1710",
		primary: "#1E6B3A",
		secondary: "#B3262D",
		accent: "#D4A017",
		muted: "#EFE6D2",
		border: "#1C1710",
	},
	dark: {
		background: "#14110C",
		foreground: "#F4EEE0",
		primary: "#6BCB8A",
		secondary: "#EE7078",
		accent: "#EBB92E",
		muted: "#241E15",
		border: "#F4EEE0",
	},
});

/** The Mardi Gras holiday scheme, in season from its window each year. */
export const MARDI_GRAS_THEME: ThemePack = definePack({
	id: "mardi-gras",
	name: "Mardi Gras",
	kind: "seasonal",
	isPaid: false,
	activeFrom: { month: 2, day: 3 },
	activeTo: { month: 3, day: 9 },
	light: {
		background: "#FAF6FD",
		foreground: "#24123A",
		primary: "#5B2A9A",
		secondary: "#1E7B4B",
		accent: "#C9A100",
		muted: "#EBE0F5",
		border: "#24123A",
	},
	dark: {
		background: "#170B26",
		foreground: "#F1E9FA",
		primary: "#B692EC",
		secondary: "#4FC083",
		accent: "#EBC93A",
		muted: "#281545",
		border: "#F1E9FA",
	},
});

/** The St. Patrick's holiday scheme, in season from its window each year. */
export const ST_PATRICKS_THEME: ThemePack = definePack({
	id: "st-patricks",
	name: "St. Patrick's",
	kind: "seasonal",
	isPaid: false,
	activeFrom: { month: 3, day: 10 },
	activeTo: { month: 3, day: 17 },
	light: {
		background: "#F4FAF3",
		foreground: "#10301A",
		primary: "#1C7A37",
		secondary: "#8A6500",
		accent: "#2FA84F",
		muted: "#E0F0DE",
		border: "#10301A",
	},
	dark: {
		background: "#0B1F11",
		foreground: "#E9F6EA",
		primary: "#6FD08A",
		secondary: "#E0B44A",
		accent: "#4FC46E",
		muted: "#173223",
		border: "#E9F6EA",
	},
});

/** The Easter holiday scheme, in season from its window each year. */
export const EASTER_THEME: ThemePack = definePack({
	id: "easter",
	name: "Easter",
	kind: "seasonal",
	isPaid: false,
	activeFrom: { month: 3, day: 22 },
	activeTo: { month: 4, day: 25 },
	light: {
		background: "#FBF8FF",
		foreground: "#2B2540",
		primary: "#6B4DA8",
		secondary: "#C2487E",
		accent: "#F2C14E",
		muted: "#EFE8F8",
		border: "#2B2540",
	},
	dark: {
		background: "#1A1626",
		foreground: "#F1ECFA",
		primary: "#B9A2EB",
		secondary: "#EE8DB4",
		accent: "#F2CB63",
		muted: "#292238",
		border: "#F1ECFA",
	},
});

/** The Earth Day holiday scheme, in season from its window each year. */
export const EARTH_DAY_THEME: ThemePack = definePack({
	id: "earth-day",
	name: "Earth Day",
	kind: "seasonal",
	isPaid: false,
	activeFrom: { month: 4, day: 15 },
	activeTo: { month: 4, day: 22 },
	light: {
		background: "#F3F9F4",
		foreground: "#12301F",
		primary: "#1B6E4A",
		secondary: "#2B6FA8",
		accent: "#3AA76D",
		muted: "#DCEBDD",
		border: "#12301F",
	},
	dark: {
		background: "#0C1A14",
		foreground: "#E6F3EA",
		primary: "#6CCB9B",
		secondary: "#6FAEE0",
		accent: "#4DBF86",
		muted: "#162B20",
		border: "#E6F3EA",
	},
});

/** The Cinco de Mayo holiday scheme, in season from its window each year. */
export const CINCO_DE_MAYO_THEME: ThemePack = definePack({
	id: "cinco-de-mayo",
	name: "Cinco de Mayo",
	kind: "seasonal",
	isPaid: false,
	activeFrom: { month: 5, day: 1 },
	activeTo: { month: 5, day: 5 },
	light: {
		background: "#FFF9F0",
		foreground: "#2A1A12",
		primary: "#1E7A3C",
		secondary: "#C8312F",
		accent: "#E8A317",
		muted: "#F6E7CF",
		border: "#2A1A12",
	},
	dark: {
		background: "#1A120C",
		foreground: "#FBEFDD",
		primary: "#6BCB86",
		secondary: "#F07868",
		accent: "#F2B63B",
		muted: "#2D2017",
		border: "#FBEFDD",
	},
});

/** The Pride holiday scheme, in season from its window each year. */
export const PRIDE_THEME: ThemePack = definePack({
	id: "pride",
	name: "Pride",
	kind: "seasonal",
	isPaid: false,
	activeFrom: { month: 6, day: 1 },
	activeTo: { month: 6, day: 30 },
	light: {
		background: "#FFFFFF",
		foreground: "#1B1B2B",
		primary: "#7A2FB0",
		secondary: "#D9480F",
		accent: "#E8317A",
		muted: "#F2EEF9",
		border: "#1B1B2B",
	},
	dark: {
		background: "#14121F",
		foreground: "#F5F2FB",
		primary: "#C59BF0",
		secondary: "#F28C52",
		accent: "#F0589A",
		muted: "#241F36",
		border: "#F5F2FB",
	},
});

/** The Juneteenth holiday scheme, in season from its window each year. */
export const JUNETEENTH_THEME: ThemePack = definePack({
	id: "juneteenth",
	name: "Juneteenth",
	kind: "seasonal",
	isPaid: false,
	activeFrom: { month: 6, day: 12 },
	activeTo: { month: 6, day: 19 },
	light: {
		background: "#FBF7F1",
		foreground: "#1F1410",
		primary: "#9C1C1C",
		secondary: "#1E6B3A",
		accent: "#D4A017",
		muted: "#F0E6D8",
		border: "#1F1410",
	},
	dark: {
		background: "#17100C",
		foreground: "#F6EDE3",
		primary: "#EE7B6F",
		secondary: "#6CCB8C",
		accent: "#EBB92E",
		muted: "#2A1D16",
		border: "#F6EDE3",
	},
});

/** The Summer holiday scheme, in season from its window each year. */
export const SUMMER_THEME: ThemePack = definePack({
	id: "summer",
	name: "Summer",
	kind: "seasonal",
	isPaid: false,
	activeFrom: { month: 7, day: 6 },
	activeTo: { month: 8, day: 31 },
	light: {
		background: "#FFFBEF",
		foreground: "#2A2410",
		primary: "#0B7C8A",
		secondary: "#C24A1B",
		accent: "#F2B01E",
		muted: "#FCEFC4",
		border: "#2A2410",
	},
	dark: {
		background: "#0E1E24",
		foreground: "#EAF6F7",
		primary: "#5CCAD6",
		secondary: "#F58A5B",
		accent: "#F5C242",
		muted: "#17323B",
		border: "#EAF6F7",
	},
});

/** The Autumn holiday scheme, in season from its window each year. */
export const AUTUMN_THEME: ThemePack = definePack({
	id: "autumn",
	name: "Autumn",
	kind: "seasonal",
	isPaid: false,
	activeFrom: { month: 9, day: 22 },
	activeTo: { month: 10, day: 9 },
	light: {
		background: "#FBF5EC",
		foreground: "#2E1B0E",
		primary: "#A04A12",
		secondary: "#7A5C14",
		accent: "#D9822B",
		muted: "#F1E3CC",
		border: "#2E1B0E",
	},
	dark: {
		background: "#1D130B",
		foreground: "#F6EAD9",
		primary: "#E9A05E",
		secondary: "#C9B25A",
		accent: "#F0953A",
		muted: "#322216",
		border: "#F6EAD9",
	},
});

/** The Diwali holiday scheme, in season from its window each year. */
export const DIWALI_THEME: ThemePack = definePack({
	id: "diwali",
	name: "Diwali",
	kind: "seasonal",
	isPaid: false,
	activeFrom: { month: 10, day: 17 },
	activeTo: { month: 11, day: 14 },
	light: {
		background: "#FFF7EB",
		foreground: "#2D1236",
		primary: "#A3195B",
		secondary: "#C2540A",
		accent: "#F2A900",
		muted: "#FBE6CC",
		border: "#2D1236",
	},
	dark: {
		background: "#1E0B26",
		foreground: "#FBEAD6",
		primary: "#F07AB0",
		secondary: "#F59A45",
		accent: "#F7B928",
		muted: "#34173F",
		border: "#FBEAD6",
	},
});

/** The Dia de Muertos holiday scheme, in season from its window each year. */
export const DIA_DE_MUERTOS_THEME: ThemePack = definePack({
	id: "dia-de-muertos",
	name: "Dia de Muertos",
	kind: "seasonal",
	isPaid: false,
	activeFrom: { month: 10, day: 28 },
	activeTo: { month: 11, day: 2 },
	light: {
		background: "#FFF8EE",
		foreground: "#2A1030",
		primary: "#7B2D9E",
		secondary: "#C2540A",
		accent: "#F0A30A",
		muted: "#F8E5CB",
		border: "#2A1030",
	},
	dark: {
		background: "#190A22",
		foreground: "#FBECD9",
		primary: "#C58BE8",
		secondary: "#F59A4A",
		accent: "#F6B52A",
		muted: "#2C1538",
		border: "#FBECD9",
	},
});

/** The Harvest holiday scheme, in season from its window each year. */
export const THANKSGIVING_THEME: ThemePack = definePack({
	id: "thanksgiving",
	name: "Harvest",
	kind: "seasonal",
	isPaid: false,
	activeFrom: { month: 11, day: 20 },
	activeTo: { month: 11, day: 28 },
	light: {
		background: "#FBF4E8",
		foreground: "#34200F",
		primary: "#8F4A12",
		secondary: "#5F6F18",
		accent: "#D28A1C",
		muted: "#F0E0C4",
		border: "#34200F",
	},
	dark: {
		background: "#1C130A",
		foreground: "#F5E8D2",
		primary: "#E0A15C",
		secondary: "#A9BE55",
		accent: "#E8A33A",
		muted: "#30210F",
		border: "#F5E8D2",
	},
});

/** Every holiday scheme, in the order they were shipped. */
export const HOLIDAY_THEMES: readonly ThemePack[] = [
	WINTER_HOLIDAYS_THEME,
	VALENTINES_THEME,
	HALLOWEEN_THEME,
	INDEPENDENCE_THEME,
	NEW_YEAR_THEME,
	LUNAR_NEW_YEAR_THEME,
	BLACK_HISTORY_THEME,
	MARDI_GRAS_THEME,
	ST_PATRICKS_THEME,
	EASTER_THEME,
	EARTH_DAY_THEME,
	CINCO_DE_MAYO_THEME,
	PRIDE_THEME,
	JUNETEENTH_THEME,
	SUMMER_THEME,
	AUTUMN_THEME,
	DIWALI_THEME,
	DIA_DE_MUERTOS_THEME,
	THANKSGIVING_THEME,
];
