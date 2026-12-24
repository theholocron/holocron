/** The options of {@link transformPath}. */
export interface TransformPathOptions {
	/** The factor every length is multiplied by (the target grid over the font's units per em). */
	scale: number;
	/** The height of the target grid. A font's y axis points up, an SVG's points down, so `y` becomes `height - y`. */
	height: number;
	/** How many decimals to keep. Defaults to 2. */
	precision?: number;
}

/** How many numbers each path command takes, and which of them are y coordinates. */
const ARITY: Record<string, number> = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };

const NUMBER = /[-+]?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/iy;

interface Segment {
	command: string;
	groups: number[][];
}

/** Reads one number (or one single digit flag of an arc, which a minifier may glue to the next number). */
function readNumber(source: string, from: number, flag: boolean): { value: number; end: number } | undefined {
	if (flag) {
		const char = source[from];

		return char === "0" || char === "1" ? { value: Number(char), end: from + 1 } : undefined;
	}

	NUMBER.lastIndex = from;
	const match = NUMBER.exec(source);

	return match ? { value: Number(match[0]), end: from + match[0].length } : undefined;
}

/** Skips whitespace and at most one comma. */
function skipSeparators(source: string, from: number): number {
	let index = from;

	while (index < source.length && /[\s,]/.test(source[index]!)) {
		index += 1;
	}

	return index;
}

/**
 * Splits path data into commands and the argument groups each one carries (`l 1 2 3 4` is one command with two groups).
 *
 * @throws when the data holds a character or a number the path grammar does not allow.
 */
export function parsePath(d: string): Segment[] {
	const segments: Segment[] = [];
	let index = skipSeparators(d, 0);

	while (index < d.length) {
		const command = d[index]!;
		const arity = ARITY[command.toLowerCase()];

		if (arity === undefined) {
			throw new Error(`Unexpected "${command}" at ${index} in path data.`);
		}

		index = skipSeparators(d, index + 1);
		const segment: Segment = { command, groups: [] };

		if (arity === 0) {
			segments.push(segment);
			continue;
		}

		// Arguments repeat until the next command letter.
		for (;;) {
			const group: number[] = [];

			for (let position = 0; position < arity; position += 1) {
				// An arc's fourth and fifth arguments are single-digit flags.
				const isFlag = command.toLowerCase() === "a" && (position === 3 || position === 4);
				const read = readNumber(d, index, isFlag);

				if (!read) {
					if (group.length === 0 && segment.groups.length > 0) {
						break;
					}

					throw new Error(`Expected a number at ${index} in path data.`);
				}

				group.push(read.value);
				index = skipSeparators(d, read.end);
			}

			if (group.length === 0) {
				break;
			}

			segment.groups.push(group);

			if (index >= d.length || /[a-z]/i.test(d[index]!)) {
				break;
			}
		}

		segments.push(segment);
	}

	return segments;
}

/** Writes a number with at most `precision` decimals, no trailing zeros and no leading zero ("-0" becomes "0"). */
export function formatNumber(value: number, precision: number): string {
	const rounded = Number(value.toFixed(precision));

	// A leading zero is never needed: 0.5 is .5, and -0.5 is -.5.
	return String(Object.is(rounded, -0) ? 0 : rounded).replace(/^(-?)0\./, "$1.");
}

/** Joins numbers with the fewest separators the path grammar allows (none before a minus sign or a second dot). */
function joinNumbers(numbers: string[]): string {
	let out = "";

	for (const number of numbers) {
		if (out === "") {
			out = number;
		} else if (number.startsWith("-")) {
			out += number;
		} else if (number.startsWith(".") && /\.\d*$/.test(out)) {
			out += number;
		} else {
			out += ` ${number}`;
		}
	}

	return out;
}

/** Turns one group of arguments from font space into SVG space. */
function transformGroup(command: string, group: number[], options: TransformPathOptions): number[] {
	const { scale, height } = options;
	const relative = command === command.toLowerCase();
	const x = (value: number) => value * scale;
	const y = (value: number) => (relative ? -value * scale : height - value * scale);

	switch (command.toLowerCase()) {
		case "h":
			return [x(group[0]!)];
		case "v":
			return [y(group[0]!)];
		case "a": {
			const [rx, ry, rotation, large, sweep, ex, ey] = group as [
				number,
				number,
				number,
				number,
				number,
				number,
				number,
			];

			// Mirroring the y axis reverses the direction of the sweep and of the rotation.
			return [rx * scale, ry * scale, -rotation, large, sweep === 0 ? 1 : 0, x(ex), y(ey)];
		}
		default:
			return group.map((value, position) => (position % 2 === 0 ? x(value) : y(value)));
	}
}

/**
 * Moves path data from a font's coordinate space (y up, `units-per-em` high) into SVG space (y down, `height` high):
 * every length is multiplied by `scale` and the y axis is flipped. Relative commands stay relative.
 *
 * @example
 * ```ts
 * transformPath("M0 0h10v10", { scale: 1, height: 20 }); // "M0 20h10v-10"
 * ```
 */
export function transformPath(d: string, options: TransformPathOptions): string {
	const precision = options.precision ?? 2;

	return parsePath(d)
		.map(({ command, groups }) => {
			if (groups.length === 0 || command.toLowerCase() === "z") {
				return command;
			}

			const numbers = groups.flatMap((group) =>
				transformGroup(command, group, options).map((n) => formatNumber(n, precision))
			);

			return command + joinNumbers(numbers);
		})
		.join("");
}
