import type { Matrix, MatrixColumn, MatrixRow, TrimmedBlock } from "./doctor-secrets.type.js";
import { fullHeading, shortHeadings } from "./matrix-headings.js";
import { trimBlock } from "./matrix-trim.js";

/** What each cell word means. Printed under the matrix every time, one meaning per line. */
export const MATRIX_LEGEND: readonly string[] = [
	"ok       present where it should be",
	"n/a      not needed here",
	"MISSING  needed here, not found",
	"extra    found here, but nothing feeds it",
	"?        could not read this place",
];

function pad(text: string, width: number): string {
	return text + " ".repeat(Math.max(0, width - text.length));
}

/** The block as a table: one line per name, one column per place, headed by `headings`. */
function table(name: string, rows: MatrixRow[], columns: MatrixColumn[], headings: string[]): string[] {
	const nameWidth = Math.max(name.length, ...rows.map((row) => row.name.length));
	const widths = columns.map((column, i) =>
		Math.max(headings[i]!.length, ...rows.map((row) => row.cells[column.id]!.length))
	);
	const line = (first: string, cells: string[]) =>
		[pad(first, nameWidth), ...cells.map((cell, i) => pad(cell, widths[i]!))].join("  ").trimEnd();
	return [
		line(name, headings),
		...rows.map((row) =>
			line(
				row.name,
				columns.map((column) => row.cells[column.id]!)
			)
		),
	];
}

/** The block turned on its side: one short paragraph per name, for a terminal too narrow for the table. */
function stacked(rows: MatrixRow[], columns: MatrixColumn[]): string[] {
	return rows.flatMap((row) => [
		row.name,
		...columns.map((column) => `  ${fullHeading(column)}: ${row.cells[column.id]}`),
	]);
}

const widest = (lines: string[]): number => Math.max(...lines.map((l) => l.length));

/** The closing line of a block that left rows or columns out, saying how to find them again. */
function leftOutLine(trimmed: TrimmedBlock): string {
	const parts: string[] = [];
	if (trimmed.leftOutNames > 0)
		parts.push(`${trimmed.leftOutNames} ${trimmed.leftOutNames === 1 ? "name" : "names"}`);
	if (trimmed.leftOutColumns.length > 0) {
		parts.push(
			`${trimmed.leftOutColumns.length === 1 ? "1 place" : `${trimmed.leftOutColumns.length} places`} (${trimmed.leftOutColumns.map(fullHeading).join(", ")})`
		);
	}
	return `  (left out, n/a everywhere: ${parts.join(" and ")}; --name <name> says how each place stands)`;
}

/**
 * One block: the full-heading table when it fits, else the table with short headings (whose legend lines come back for
 * the legend), else the block on its side.
 */
function block(
	title: string,
	noun: string,
	allRows: MatrixRow[],
	allColumns: MatrixColumn[],
	width: number
): { lines: string[]; legend: string[] } {
	if (allRows.length === 0) return { lines: [title, `  (no ${noun} declared or found)`], legend: [] };
	const trimmed = trimBlock(allRows, allColumns);
	const { rows, columns } = trimmed;
	const closing = trimmed.leftOutNames + trimmed.leftOutColumns.length > 0 ? [leftOutLine(trimmed)] : [];
	if (rows.length === 0) return { lines: [title, ...closing], legend: [] };
	const full = table("name", rows, columns, columns.map(fullHeading));
	if (widest(full) <= width) return { lines: [title, ...full, ...closing], legend: [] };
	const short = shortHeadings(columns);
	if (short !== undefined) {
		const compact = table("name", rows, columns, short.headings);
		if (widest(compact) <= width) return { lines: [title, ...compact, ...closing], legend: short.legend };
	}
	return { lines: [title, ...stacked(rows, columns), ...closing], legend: [] };
}

/**
 * Lays the matrix out as text: a heading and a block for the secrets, the same for the variables, then the legend.
 * The cells are words, not symbols or colour, so a pipe or a log reads the same. When the table would pass `width`
 * columns the headings are shortened (the legend then defines them), and when it still does not fit it is turned on its
 * side (one paragraph per name) instead of wrapping mid-row. Rows and columns that are `n/a` everywhere are left out
 * and counted in a closing line.
 *
 * @param matrix - The matrix.
 * @param width - The terminal's width in columns.
 * @param only - Show only one block.
 */
export function renderMatrix(matrix: Matrix, width: number, only?: "secrets" | "variables"): string[] {
	const out: string[] = [];
	const legend: string[] = [];
	if (only !== "variables") {
		const secrets = block("Secrets", "secrets", matrix.secrets, matrix.columns.secret, width);
		out.push(...secrets.lines, "");
		legend.push(...secrets.legend);
	}
	if (only !== "secrets") {
		const variables = block("Variables", "variables", matrix.variables, matrix.columns.variable, width);
		out.push(...variables.lines, "");
		legend.push(...variables.legend);
	}
	out.push("Legend", ...MATRIX_LEGEND.map((line) => `  ${line}`));
	const headings = [...new Set(legend)];
	if (headings.length > 0) out.push("", "Headings", ...headings.map((line) => `  ${line}`));
	return out;
}
