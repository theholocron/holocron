import { definePack, type ThemePack } from "../themes";

// Everyday packs: always available, never tied to a date. Each is saved like any other non-default theme (it takes one
// of the user's slots). Ids are stored in user preferences, so they never change once shipped.

/** The Ocean everyday scheme, always available. */
export const OCEAN_THEME: ThemePack = definePack({
	id: "ocean",
	name: "Ocean",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#F2F8FB",
		foreground: "#0C2433",
		primary: "#0B6A94",
		secondary: "#12857F",
		accent: "#1AA3C4",
		muted: "#DCECF3",
		border: "#0C2433",
	},
	dark: {
		background: "#08161F",
		foreground: "#E3F1F7",
		primary: "#5BC0E8",
		secondary: "#4FD1C5",
		accent: "#38B6DD",
		muted: "#112A38",
		border: "#E3F1F7",
	},
});

/** The Forest everyday scheme, always available. */
export const FOREST_THEME: ThemePack = definePack({
	id: "forest",
	name: "Forest",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#F4F8F2",
		foreground: "#14281A",
		primary: "#2F6B3A",
		secondary: "#7A5A2B",
		accent: "#4C9A52",
		muted: "#E1EBDC",
		border: "#14281A",
	},
	dark: {
		background: "#0C1610",
		foreground: "#E6F0E4",
		primary: "#7CC287",
		secondary: "#C9A26B",
		accent: "#5DB36A",
		muted: "#16261B",
		border: "#E6F0E4",
	},
});

/** The Sunset everyday scheme, always available. */
export const SUNSET_THEME: ThemePack = definePack({
	id: "sunset",
	name: "Sunset",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#FFF6F1",
		foreground: "#3A1A24",
		primary: "#B83A0A",
		secondary: "#9D2B6B",
		accent: "#F2733A",
		muted: "#FCE3D6",
		border: "#3A1A24",
	},
	dark: {
		background: "#1F0F18",
		foreground: "#FDEBE2",
		primary: "#F59A6B",
		secondary: "#E57AB5",
		accent: "#F58A4E",
		muted: "#33182A",
		border: "#FDEBE2",
	},
});

/** The Midnight everyday scheme, always available. */
export const MIDNIGHT_THEME: ThemePack = definePack({
	id: "midnight",
	name: "Midnight",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#F3F5FB",
		foreground: "#10142B",
		primary: "#2E3F9E",
		secondary: "#5B3FA8",
		accent: "#4C6FE0",
		muted: "#E0E5F5",
		border: "#10142B",
	},
	dark: {
		background: "#070A18",
		foreground: "#E6E9F8",
		primary: "#8FA2F5",
		secondary: "#B49BF0",
		accent: "#6B8CF5",
		muted: "#111733",
		border: "#E6E9F8",
	},
});

/** The Mono everyday scheme, always available. */
export const MONO_THEME: ThemePack = definePack({
	id: "mono",
	name: "Mono",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#FFFFFF",
		foreground: "#111111",
		primary: "#222222",
		secondary: "#555555",
		accent: "#888888",
		muted: "#F0F0F0",
		border: "#111111",
	},
	dark: {
		background: "#0B0B0B",
		foreground: "#F2F2F2",
		primary: "#E6E6E6",
		secondary: "#A8A8A8",
		accent: "#8A8A8A",
		muted: "#1A1A1A",
		border: "#F2F2F2",
	},
});

/** The High Contrast everyday scheme, always available. */
export const HIGH_CONTRAST_THEME: ThemePack = definePack({
	id: "high-contrast",
	name: "High Contrast",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#FFFFFF",
		foreground: "#000000",
		primary: "#0000CC",
		secondary: "#8A0000",
		accent: "#FFD400",
		muted: "#EDEDED",
		border: "#000000",
	},
	dark: {
		background: "#000000",
		foreground: "#FFFFFF",
		primary: "#7FB2FF",
		secondary: "#FF8A8A",
		accent: "#FFE23D",
		muted: "#1A1A1A",
		border: "#FFFFFF",
	},
});

/** The Sepia everyday scheme, always available. */
export const SEPIA_THEME: ThemePack = definePack({
	id: "sepia",
	name: "Sepia",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#F6EEDC",
		foreground: "#3B2A1A",
		primary: "#7A4B1E",
		secondary: "#8A6A3A",
		accent: "#B9772E",
		muted: "#EADCBF",
		border: "#3B2A1A",
	},
	dark: {
		background: "#231A10",
		foreground: "#EFE0C4",
		primary: "#D9A566",
		secondary: "#BFA06A",
		accent: "#D08A3E",
		muted: "#33261A",
		border: "#EFE0C4",
	},
});

/** The Terminal everyday scheme, always available. */
export const TERMINAL_THEME: ThemePack = definePack({
	id: "terminal",
	name: "Terminal",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#F1F7F1",
		foreground: "#0F2A12",
		primary: "#14702A",
		secondary: "#5C5C00",
		accent: "#1FA33A",
		muted: "#DDEBDD",
		border: "#0F2A12",
	},
	dark: {
		background: "#050A05",
		foreground: "#7DFF8F",
		primary: "#3CE05A",
		secondary: "#B8E04A",
		accent: "#2FD14B",
		muted: "#0E1A0E",
		border: "#7DFF8F",
	},
});

/** The Candy everyday scheme, always available. */
export const CANDY_THEME: ThemePack = definePack({
	id: "candy",
	name: "Candy",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#FFF4FA",
		foreground: "#3A1236",
		primary: "#B0147F",
		secondary: "#0E7E8A",
		accent: "#FF5CA8",
		muted: "#FCE0F0",
		border: "#3A1236",
	},
	dark: {
		background: "#1F0C21",
		foreground: "#FDE9F6",
		primary: "#F57ACB",
		secondary: "#4FD5DE",
		accent: "#FF6DB3",
		muted: "#341338",
		border: "#FDE9F6",
	},
});

/** The Nordic everyday scheme, always available. */
export const NORDIC_THEME: ThemePack = definePack({
	id: "nordic",
	name: "Nordic",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#EEF1F6",
		foreground: "#26303F",
		primary: "#2F5F8F",
		secondary: "#3F7A6A",
		accent: "#6BA7C2",
		muted: "#E0E6EE",
		border: "#26303F",
	},
	dark: {
		background: "#1F2733",
		foreground: "#E8EDF4",
		primary: "#8DBEDB",
		secondary: "#9CC4A0",
		accent: "#78A9CC",
		muted: "#2B3544",
		border: "#E8EDF4",
	},
});

/** The Nocturne everyday scheme, always available. */
export const NOCTURNE_THEME: ThemePack = definePack({
	id: "nocturne",
	name: "Nocturne",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#F7F4FB",
		foreground: "#1F1830",
		primary: "#6B3FB5",
		secondary: "#B83280",
		accent: "#D6459A",
		muted: "#EAE3F4",
		border: "#1F1830",
	},
	dark: {
		background: "#17141F",
		foreground: "#F0EEF8",
		primary: "#B79CF2",
		secondary: "#F57DB8",
		accent: "#7EE0A6",
		muted: "#25202F",
		border: "#F0EEF8",
	},
});

/** The Desert everyday scheme, always available. */
export const DESERT_THEME: ThemePack = definePack({
	id: "desert",
	name: "Desert",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#FBF3E6",
		foreground: "#3A2412",
		primary: "#A64A18",
		secondary: "#7A5F26",
		accent: "#D98A3D",
		muted: "#F1E0C3",
		border: "#3A2412",
	},
	dark: {
		background: "#211610",
		foreground: "#F5E6D0",
		primary: "#E88B57",
		secondary: "#D2B06A",
		accent: "#E39A4C",
		muted: "#35241A",
		border: "#F5E6D0",
	},
});

/** The Aurora everyday scheme, always available. */
export const AURORA_THEME: ThemePack = definePack({
	id: "aurora",
	name: "Aurora",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#F1F9F7",
		foreground: "#0E2A2E",
		primary: "#0F7A6B",
		secondary: "#6B3FB5",
		accent: "#2CC9A0",
		muted: "#DAEDEA",
		border: "#0E2A2E",
	},
	dark: {
		background: "#07151C",
		foreground: "#E2F6F1",
		primary: "#5EE0BE",
		secondary: "#B79CF2",
		accent: "#3DDCB0",
		muted: "#10282F",
		border: "#E2F6F1",
	},
});

/** The Lavender everyday scheme, always available. */
export const LAVENDER_THEME: ThemePack = definePack({
	id: "lavender",
	name: "Lavender",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#F8F5FD",
		foreground: "#2A2140",
		primary: "#6F4FB8",
		secondary: "#A0407F",
		accent: "#9B7EE0",
		muted: "#ECE6F7",
		border: "#2A2140",
	},
	dark: {
		background: "#19142A",
		foreground: "#EFEAFA",
		primary: "#B9A3EE",
		secondary: "#E88BC4",
		accent: "#A68BEA",
		muted: "#271F3F",
		border: "#EFEAFA",
	},
});

/** The Coffee everyday scheme, always available. */
export const COFFEE_THEME: ThemePack = definePack({
	id: "coffee",
	name: "Coffee",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#F7F0E8",
		foreground: "#2B1B12",
		primary: "#6F4222",
		secondary: "#7C5A3A",
		accent: "#B07040",
		muted: "#E9DCCB",
		border: "#2B1B12",
	},
	dark: {
		background: "#1A120C",
		foreground: "#F0E3D3",
		primary: "#D2A074",
		secondary: "#B89A7C",
		accent: "#C98B55",
		muted: "#2C1E15",
		border: "#F0E3D3",
	},
});

/** The Sakura everyday scheme, always available. */
export const SAKURA_THEME: ThemePack = definePack({
	id: "sakura",
	name: "Sakura",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#FFF5F7",
		foreground: "#3B1A26",
		primary: "#B0305E",
		secondary: "#7C4F99",
		accent: "#F28BAA",
		muted: "#FBE4EA",
		border: "#3B1A26",
	},
	dark: {
		background: "#20111A",
		foreground: "#FBE9EF",
		primary: "#F29BB8",
		secondary: "#C7A0DD",
		accent: "#F4A0BC",
		muted: "#351C28",
		border: "#FBE9EF",
	},
});

/** The Mint everyday scheme, always available. */
export const MINT_THEME: ThemePack = definePack({
	id: "mint",
	name: "Mint",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#F1FAF6",
		foreground: "#0F2F26",
		primary: "#0E7C5C",
		secondary: "#2B7FA3",
		accent: "#3DC79B",
		muted: "#D9F0E6",
		border: "#0F2F26",
	},
	dark: {
		background: "#0A1A16",
		foreground: "#E2F6EE",
		primary: "#5FD9B0",
		secondary: "#6FB8D6",
		accent: "#44D1A3",
		muted: "#12302A",
		border: "#E2F6EE",
	},
});

/** The Slate everyday scheme, always available. */
export const SLATE_THEME: ThemePack = definePack({
	id: "slate",
	name: "Slate",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#F3F5F7",
		foreground: "#1B232C",
		primary: "#3E5C76",
		secondary: "#5B6B7C",
		accent: "#5E8FB8",
		muted: "#E1E6EB",
		border: "#1B232C",
	},
	dark: {
		background: "#12171D",
		foreground: "#E7ECF1",
		primary: "#8FB4D6",
		secondary: "#9AA8B6",
		accent: "#6FA0CB",
		muted: "#1E262F",
		border: "#E7ECF1",
	},
});

/** The Citrus everyday scheme, always available. */
export const CITRUS_THEME: ThemePack = definePack({
	id: "citrus",
	name: "Citrus",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#FFFCEB",
		foreground: "#2C2A08",
		primary: "#6E6200",
		secondary: "#C8480E",
		accent: "#F2C500",
		muted: "#F7F0C0",
		border: "#2C2A08",
	},
	dark: {
		background: "#1B1A07",
		foreground: "#F8F5D0",
		primary: "#E6D23C",
		secondary: "#F5885A",
		accent: "#F2D43D",
		muted: "#2D2B0C",
		border: "#F8F5D0",
	},
});

/** The Blueprint everyday scheme, always available. */
export const BLUEPRINT_THEME: ThemePack = definePack({
	id: "blueprint",
	name: "Blueprint",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#EEF4FB",
		foreground: "#0E2038",
		primary: "#1C4E9A",
		secondary: "#A0501A",
		accent: "#2F7DE1",
		muted: "#DAE6F4",
		border: "#0E2038",
	},
	dark: {
		background: "#0A2145",
		foreground: "#E6F0FF",
		primary: "#8DBDFF",
		secondary: "#FFB070",
		accent: "#5CA0FF",
		muted: "#12306A",
		border: "#E6F0FF",
	},
});

/** The Ember everyday scheme, always available. */
export const EMBER_THEME: ThemePack = definePack({
	id: "ember",
	name: "Ember",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#FFF3EE",
		foreground: "#2D120C",
		primary: "#B3260F",
		secondary: "#8A5400",
		accent: "#F0502A",
		muted: "#FADBD0",
		border: "#2D120C",
	},
	dark: {
		background: "#1A0B08",
		foreground: "#FBE8E0",
		primary: "#F27A5E",
		secondary: "#E8B04A",
		accent: "#F2603A",
		muted: "#2E140E",
		border: "#FBE8E0",
	},
});

/** The Glacier everyday scheme, always available. */
export const GLACIER_THEME: ThemePack = definePack({
	id: "glacier",
	name: "Glacier",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#F2FAFD",
		foreground: "#0E2733",
		primary: "#1B6F8F",
		secondary: "#5A6FA5",
		accent: "#6CCBE8",
		muted: "#DCEEF5",
		border: "#0E2733",
	},
	dark: {
		background: "#0B1B24",
		foreground: "#E4F4FA",
		primary: "#74CDEB",
		secondary: "#9FB1E6",
		accent: "#5CC0E3",
		muted: "#132D3A",
		border: "#E4F4FA",
	},
});

/** The Storm everyday scheme, always available. */
export const STORM_THEME: ThemePack = definePack({
	id: "storm",
	name: "Storm",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#F1F2F5",
		foreground: "#1B1E26",
		primary: "#4A5A8A",
		secondary: "#5E6B7A",
		accent: "#7C8FD0",
		muted: "#E1E3EA",
		border: "#1B1E26",
	},
	dark: {
		background: "#14161C",
		foreground: "#E6E8EF",
		primary: "#A3B1E6",
		secondary: "#A5AEC0",
		accent: "#8497DB",
		muted: "#212430",
		border: "#E6E8EF",
	},
});

/** The Meadow everyday scheme, always available. */
export const MEADOW_THEME: ThemePack = definePack({
	id: "meadow",
	name: "Meadow",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#F8FAEE",
		foreground: "#222B10",
		primary: "#4F6B0E",
		secondary: "#A0502A",
		accent: "#9BC53D",
		muted: "#E7EDCC",
		border: "#222B10",
	},
	dark: {
		background: "#141A0A",
		foreground: "#EEF3DC",
		primary: "#B5D95E",
		secondary: "#E39A74",
		accent: "#A5CF48",
		muted: "#232C12",
		border: "#EEF3DC",
	},
});

/** The Neon everyday scheme, always available. */
export const NEON_THEME: ThemePack = definePack({
	id: "neon",
	name: "Neon",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#F4F1FF",
		foreground: "#17102E",
		primary: "#6A2BE0",
		secondary: "#B0146E",
		accent: "#00A8C6",
		muted: "#E4DDFB",
		border: "#17102E",
	},
	dark: {
		background: "#0B0818",
		foreground: "#F2EEFF",
		primary: "#B28BFF",
		secondary: "#FF5CB8",
		accent: "#22E0F2",
		muted: "#181030",
		border: "#F2EEFF",
	},
});

/** The Retro everyday scheme, always available. */
export const RETRO_THEME: ThemePack = definePack({
	id: "retro",
	name: "Retro",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#FBF1DC",
		foreground: "#2B2118",
		primary: "#1F6F6A",
		secondary: "#B04A15",
		accent: "#E3A72F",
		muted: "#F0E1BE",
		border: "#2B2118",
	},
	dark: {
		background: "#1E1810",
		foreground: "#F6E8C8",
		primary: "#5EC4BC",
		secondary: "#EE8A55",
		accent: "#EFB93D",
		muted: "#322819",
		border: "#F6E8C8",
	},
});

/** The Tropical everyday scheme, always available. */
export const TROPICAL_THEME: ThemePack = definePack({
	id: "tropical",
	name: "Tropical",
	kind: "custom",
	isPaid: false,
	light: {
		background: "#F2FBF6",
		foreground: "#10302B",
		primary: "#0B7A6E",
		secondary: "#C2255C",
		accent: "#FF8A3D",
		muted: "#D8F1E6",
		border: "#10302B",
	},
	dark: {
		background: "#0A1D1A",
		foreground: "#E2F7EF",
		primary: "#4FD7C3",
		secondary: "#FF7FA8",
		accent: "#FF9A52",
		muted: "#12332D",
		border: "#E2F7EF",
	},
});

/** Every everyday scheme, in the order they were shipped. */
export const EVERYDAY_THEMES: readonly ThemePack[] = [
	OCEAN_THEME,
	FOREST_THEME,
	SUNSET_THEME,
	MIDNIGHT_THEME,
	MONO_THEME,
	HIGH_CONTRAST_THEME,
	SEPIA_THEME,
	TERMINAL_THEME,
	CANDY_THEME,
	NORDIC_THEME,
	NOCTURNE_THEME,
	DESERT_THEME,
	AURORA_THEME,
	LAVENDER_THEME,
	COFFEE_THEME,
	SAKURA_THEME,
	MINT_THEME,
	SLATE_THEME,
	CITRUS_THEME,
	BLUEPRINT_THEME,
	EMBER_THEME,
	GLACIER_THEME,
	STORM_THEME,
	MEADOW_THEME,
	NEON_THEME,
	RETRO_THEME,
	TROPICAL_THEME,
];
