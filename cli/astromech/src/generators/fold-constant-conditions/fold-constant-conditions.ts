const LITERAL = /^(?:'(?:[^']|'')*'|true|false|-?\d+(?:\.\d+)?)$/;

/**
 * The text with each `if: ${{ A == B }}` (or `!=`) whose two sides are literals of one kind settled. Filling an
 * `inputs.<name>` of a reusable workflow with the caller's value makes such conditions (`'' == ''`, `false == true`), and
 * actionlint rejects a constant one (`if-cond`), `if: false` too. A condition that is always true loses its `if:` line; one
 * that never is removes the step or job it belongs to, since it can never run (a job another job needs stays, with
 * `if: false`). A condition with anything else in it is left as it is. A line scan, not a pattern over the text.
 *
 * @param text - The workflow's text.
 */
export function foldConstantConditions(text: string): string {
	const lines: string[] = [];
	const never: number[] = [];
	// The column of a `- ` that began a step whose first key was a true `if:`: the next line, the step's next key, takes it over.
	let dashColumn: number | undefined;
	for (const line of text.split("\n")) {
		if (dashColumn !== undefined) {
			lines.push(`${" ".repeat(dashColumn)}- ${line.trimStart()}`);
			dashColumn = undefined;
			continue;
		}
		const verdict = verdictOf(line.trimStart().replace(/^- /, ""));
		if (verdict === undefined) lines.push(line);
		else if (verdict === false) {
			never.push(lines.length);
			lines.push(`${line.slice(0, line.indexOf("if:"))}if: false`);
		} else if (line.trimStart().startsWith("- ")) dashColumn = line.indexOf("- ");
	}
	// Bottom to top, so a removal does not move the lines still to be looked at.
	for (const at of never.reverse()) removeOwner(lines, at);
	return lines.join("\n");
}

const indentOf = (line: string): number => line.length - line.trimStart().length;

/** Removes the step or job whose `if: false` is on line `at`, unless another job needs that job. */
function removeOwner(lines: string[], at: number): void {
	const dashed = lines[at]!.trimStart().startsWith("- ");
	const keyColumn = indentOf(lines[at]!) + (dashed ? 2 : 0);
	// Where the owner begins: this line for a step that opens with its `if:`, else the nearest line above that is less indented.
	let start = at;
	if (!dashed) {
		while (start > 0 && (lines[start]!.trim() === "" || indentOf(lines[start]!) >= keyColumn)) start--;
	}
	const isStep = lines[start]!.trimStart().startsWith("- ");
	let end = at + 1;
	while (end < lines.length && (lines[end]!.trim() === "" || indentOf(lines[end]!) >= keyColumn)) end++;
	// The blank line before the next owner stays with it.
	while (lines[end - 1]!.trim() === "") end--;
	if (!isStep) {
		const id = lines[start]!.trim().replace(/:$/, "");
		const outside = [...lines.slice(0, start), ...lines.slice(end)].map((line) => line.trim());
		if (outside.some((line) => neededBy(line, id))) return;
	}
	lines.splice(start, end - start);
	// No blank line is left where there was none to separate: after a blank line, or right after a `key:` that opens a list.
	const before = lines[start - 1]?.trimEnd() ?? "";
	if (lines[start]?.trim() === "" && (before === "" || before.endsWith(":"))) lines.splice(start, 1);
}

/** Whether the line is a `needs` of the job `id`: `needs: id`, an entry of a `needs:` list, or `needs.id.` in an expression. */
function neededBy(line: string, id: string): boolean {
	return (
		line.includes(`needs.${id}.`) ||
		line === `needs: ${id}` ||
		line === `- ${id}` ||
		(line.startsWith("needs:") && line.includes(id))
	);
}

/** `true` or `false` for a line that is a constant `if:`, `undefined` for any other line. */
function verdictOf(line: string): boolean | undefined {
	if (!line.startsWith("if: ${{ ") || !line.endsWith(" }}")) return undefined;
	const inner = line.slice("if: ${{ ".length, -" }}".length);
	for (const op of [" == ", " != "]) {
		const parts = inner.split(op);
		if (parts.length !== 2 || !LITERAL.test(parts[0]!) || !LITERAL.test(parts[1]!)) continue;
		const quoted = [parts[0]!, parts[1]!].map((side) => side.startsWith("'"));
		if (quoted[0] !== quoted[1]) return undefined;
		return (parts[0] === parts[1]) === (op === " == ");
	}
	return undefined;
}
