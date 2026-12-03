import type { MatrixColumn, MatrixHeadings } from "./doctor-secrets.type.js";

const SHORT_GROUPS: Readonly<Record<string, string>> = { "1Password": "1P", GitHub: "GH" };
const ENV_PREFIX = "env ";

/**
 * A column's full heading: its group and its label, such as `GitHub env sentinel-production`.
 *
 * @param column - The column.
 */
export function fullHeading(column: MatrixColumn): string {
	return `${column.group} ${column.label}`;
}

function isEnvironment(column: MatrixColumn): boolean {
	return column.group === "GitHub" && column.label.startsWith(ENV_PREFIX);
}

function shortHeading(column: MatrixColumn): string {
	if (isEnvironment(column)) return column.label.slice(ENV_PREFIX.length);
	return `${SHORT_GROUPS[column.group] ?? column.group} ${column.label}`;
}

/**
 * The short headings of a block's columns, with the legend lines that define every abbreviation or bare name used:
 * `1Password` is `1P`, `GitHub` is `GH`, and a GitHub environment's column is headed by the environment's name alone.
 * Any other group keeps its full heading. Returns nothing when two short headings would be the same, because a heading
 * must name exactly one place.
 *
 * @param columns - The block's columns.
 */
export function shortHeadings(columns: MatrixColumn[]): MatrixHeadings | undefined {
	const headings = columns.map(shortHeading);
	if (new Set(headings).size !== headings.length) return undefined;
	const legend = new Set<string>();
	for (const column of columns) {
		if (isEnvironment(column)) legend.add(`${shortHeading(column)}  GitHub environment ${shortHeading(column)}`);
		else if (column.group in SHORT_GROUPS) legend.add(`${SHORT_GROUPS[column.group]}  ${column.group}`);
	}
	return { headings, legend: [...legend] };
}
