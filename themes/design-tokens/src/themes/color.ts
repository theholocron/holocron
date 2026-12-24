// Small hex-colour helpers for theme work. Hex in, hex out: every ThemePalette value is a `#RRGGBB` string.

/** A colour as its red, green and blue channels, each 0 to 255. */
export type Rgb = readonly [number, number, number];

const clamp = (n: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, n));

/**
 * Reads a hex colour.
 *
 * @param hex - `#RGB` or `#RRGGBB`.
 * @returns The channels.
 * @throws When the string is not a hex colour.
 */
export function hexToRgb(hex: string): Rgb {
	const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
	if (!match) {
		throw new Error(`Not a hex colour: "${hex}"`);
	}
	const digits = match[1];
	const full = digits.length === 3 ? [...digits].map((c) => c + c).join("") : digits;
	return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
}

/**
 * Writes channels as an upper-case hex colour, rounding and clamping each to 0 to 255.
 *
 * @param rgb - The channels.
 * @returns `#RRGGBB`.
 */
export function rgbToHex([r, g, b]: Rgb): string {
	const part = (n: number) =>
		Math.round(clamp(n, 0, 255))
			.toString(16)
			.padStart(2, "0");
	return `#${part(r)}${part(g)}${part(b)}`.toUpperCase();
}

/** Linear blend: 0 returns `from`, 1 returns `to`. */
export function mix(from: string, to: string, amount: number): string {
	const a = hexToRgb(from);
	const b = hexToRgb(to);
	const t = clamp(amount);
	return rgbToHex([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
}

/** HSL (h in degrees, s and l in 0..1) to hex. */
export function hslToHex(h: number, s: number, l: number): string {
	const hue = ((h % 360) + 360) % 360;
	const sat = clamp(s);
	const light = clamp(l);
	const c = (1 - Math.abs(2 * light - 1)) * sat;
	const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
	const m = light - c / 2;
	const [r, g, b] =
		hue < 60
			? [c, x, 0]
			: hue < 120
				? [x, c, 0]
				: hue < 180
					? [0, c, x]
					: hue < 240
						? [0, x, c]
						: hue < 300
							? [x, 0, c]
							: [c, 0, x];
	return rgbToHex([(r + m) * 255, (g + m) * 255, (b + m) * 255]);
}

/** WCAG relative luminance. */
export function luminance(hex: string): number {
	const [r, g, b] = hexToRgb(hex).map((v) => {
		const s = v / 255;
		return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
	}) as [number, number, number];
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio, 1 to 21. */
export function contrast(a: string, b: string): number {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
	return (hi + 0.05) / (lo + 0.05);
}

/** Whichever of `candidates` reads best on `background`. */
export function readableOn(background: string, ...candidates: string[]): string {
	return candidates.reduce((best, next) => (contrast(next, background) > contrast(best, background) ? next : best));
}
