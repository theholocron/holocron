/**
 * The colour roles of a brand, by purpose rather than by value, so a consumer never binds to a hex.
 * `surface` is what text sits on, `ink` is the text and line colour, `accent` is for emphasis.
 */
export type BrandColors = {
	/** What text sits on. */
	surface: {
		/** The main background. */
		base: string;
		/** A secondary background, such as a card. */
		subtle: string;
	};
	/** The text and line colours. */
	ink: {
		/** The main text colour. */
		primary: string;
		/** A quieter text colour for secondary copy. */
		muted: string;
	};
	/** The colours for emphasis. */
	accent: {
		/** The main accent. */
		primary: string;
		/** A second accent. */
		secondary: string;
	};
};

/** A brand: one set of colours for each mode. */
export type Brand<C extends BrandColors = BrandColors> = {
	/** The colours on a light background. */
	light: C;
	/** The colours on a dark background. */
	dark: C;
};

/** WCAG 2.x AA minimum contrast for normal-size text. */
export const WCAG_AA = 4.5;

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

function channel(value: number): number {
	const c = value / 255;
	return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** The WCAG relative luminance of a `#rgb` or `#rrggbb` colour, from 0 (black) to 1 (white). */
export function relativeLuminance(hex: string): number {
	if (!HEX.test(hex)) {
		throw new Error(`Invalid colour "${hex}": expected a #rgb or #rrggbb hex value.`);
	}
	const digits = hex.length === 4 ? [...hex.slice(1)].map((d) => d + d).join("") : hex.slice(1);
	const [r, g, b] = [0, 2, 4].map((i) => channel(Number.parseInt(digits.slice(i, i + 2), 16)));
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The WCAG contrast ratio of two colours, from 1 (identical) to 21 (black on white). */
export function contrastRatio(a: string, b: string): number {
	const [la, lb] = [relativeLuminance(a), relativeLuminance(b)];
	return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function checkMode(mode: string, colors: BrandColors): void {
	for (const [inkRole, ink] of Object.entries(colors.ink)) {
		for (const [surfaceRole, surface] of Object.entries(colors.surface)) {
			const ratio = contrastRatio(ink, surface);
			if (ratio < WCAG_AA) {
				throw new Error(
					`${mode}: ink.${inkRole} (${ink}) on surface.${surfaceRole} (${surface}) has a contrast of ` +
						`${ratio.toFixed(2)}:1, below the WCAG AA minimum of ${WCAG_AA}:1.`
				);
			}
		}
	}
}

/**
 * Defines a brand from its light and dark colours. Every `ink` role must reach WCAG AA (4.5:1) on every `surface`
 * role in both modes; otherwise it throws an error naming the mode and the pair. The colours may carry extra roles
 * beyond `BrandColors`; they are kept in the result's type.
 */
export function defineBrand<C extends BrandColors>(brand: Brand<C>): Brand<C> {
	checkMode("light", brand.light);
	checkMode("dark", brand.dark);
	return brand;
}
