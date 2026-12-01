import type { MatrixColumn, MatrixRow, TrimmedBlock } from "./doctor-secrets.type.js";

/**
 * Leaves out of one block what says nothing: a place column whose every cell is `n/a` and a row whose every cell is
 * `n/a`. Nothing is hidden that a failing or `extra` cell could show, because only `n/a` is left out.
 *
 * @param rows - The block's rows.
 * @param columns - The block's columns.
 */
export function trimBlock(rows: MatrixRow[], columns: MatrixColumn[]): TrimmedBlock {
	const keptColumns = columns.filter((column) => rows.some((row) => row.cells[column.id] !== "n/a"));
	const keptRows = rows.filter((row) => columns.some((column) => row.cells[column.id] !== "n/a"));
	return {
		rows: keptRows,
		columns: keptColumns,
		leftOutNames: rows.length - keptRows.length,
		leftOutColumns: columns.filter((column) => !keptColumns.includes(column)),
	};
}
