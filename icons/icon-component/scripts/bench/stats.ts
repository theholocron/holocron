/** The median of a list of numbers (the mean of the middle two for an even count). */
export function median(values: number[]): number {
	if (values.length === 0) {
		return Number.NaN;
	}

	const sorted = [...values].sort((a, b) => a - b);
	const middle = Math.floor(sorted.length / 2);

	return sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/** Lays rows out as a Markdown table. */
export function table(header: string[], rows: string[][]): string {
	const line = (cells: string[]) => `| ${cells.join(" | ")} |`;

	return [line(header), line(header.map(() => "---")), ...rows.map(line)].join("\n");
}
