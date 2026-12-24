import { contrast, hslToHex, mix, readableOn } from "./color";
import { definePack } from "./define";
import type { ThemePack, ThemePaletteInput } from "./theme.type";

/** The least contrast, as a WCAG ratio, body text may have against its background in a generated scheme. */
export const MIN_TEXT_CONTRAST = 4.5;

// Deterministic 32-bit hash (FNV-1a) and PRNG (mulberry32): the same seed gives the same theme on every platform.
function hashSeed(seed: string): number {
	let h = 0x811c9dc5;
	for (let i = 0; i < seed.length; i++) {
		h ^= seed.charCodeAt(i);
		h = Math.imul(h, 0x01000193);
	}
	return h >>> 0;
}

function rng(seed: string): () => number {
	let a = hashSeed(seed);
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

// Push `fg` towards black or white until it reaches `ratio` against `bg`.
function ensureContrast(fg: string, bg: string, ratio: number): string {
	const target = readableOn(bg, "#000000", "#FFFFFF");
	let out = fg;
	for (let step = 1; step <= 20 && contrast(out, bg) < ratio; step++) {
		out = mix(fg, target, step / 20);
	}
	return out;
}

function palette(hue: number, accentHue: number, sat: number, dark: boolean): ThemePaletteInput {
	const background = hslToHex(hue, sat * (dark ? 0.35 : 0.5), dark ? 0.1 : 0.96);
	const foreground = ensureContrast(hslToHex(hue, sat * 0.3, dark ? 0.9 : 0.14), background, MIN_TEXT_CONTRAST);
	return {
		background,
		foreground,
		primary: ensureContrast(hslToHex(hue, sat, dark ? 0.7 : 0.38), background, 3),
		secondary: hslToHex(accentHue, sat * 0.8, dark ? 0.62 : 0.55),
		accent: hslToHex(accentHue, sat, dark ? 0.68 : 0.58),
		muted: hslToHex(hue, sat * (dark ? 0.3 : 0.45), dark ? 0.16 : 0.91),
		border: foreground,
	};
}

/** Builds a complete, readable theme pack from a seed string. Same seed, same pack. */
export function generateThemePack(seed: string): ThemePack {
	const next = rng(seed);
	const hue = Math.floor(next() * 360);
	const accentHue = (hue + 120 + Math.floor(next() * 120)) % 360;
	const sat = 0.45 + next() * 0.4;
	return definePack({
		id: `seed-${hashSeed(seed).toString(36)}`,
		name: "Shuffled",
		kind: "custom",
		isPaid: false,
		light: palette(hue, accentHue, sat, false),
		dark: palette(hue, accentHue, sat, true),
	});
}

/**
 * Makes a seed for {@link generateThemePack}.
 *
 * @param random - A source of numbers from 0 up to 1. Defaults to `Math.random`.
 * @returns A short base-36 string.
 */
export function randomSeed(random: () => number = Math.random): string {
	return Math.floor(random() * 0xffffffff).toString(36);
}
