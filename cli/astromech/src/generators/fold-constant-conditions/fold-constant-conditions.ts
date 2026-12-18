const LITERAL = /^(?:'(?:[^']|'')*'|true|false|-?\d+(?:\.\d+)?)$/;

/**
 * The text with each `if: ${{ A == B }}` (or `!=`) whose two sides are literals of one kind settled: a condition that is
 * true loses its `if:` line, and one that is false becomes `if: false`. Filling an `inputs.<name>` of a reusable workflow
 * with the caller's value makes such conditions (`'' == ''`, `false == true`), and actionlint rejects a constant one
 * (`if-cond`). A condition with anything else in it is left as it is. A line scan, not a pattern over the text.
 *
 * @param text - The workflow's text.
 */
export function foldConstantConditions(text: string): string {
	const kept: string[] = [];
	// The column of a `- ` that began a step whose first key was a true `if:`: the next line, the step's next key, takes it over.
	let dashColumn: number | undefined;
	for (const line of text.split("\n")) {
		if (dashColumn !== undefined) {
			kept.push(`${" ".repeat(dashColumn)}- ${line.trimStart()}`);
			dashColumn = undefined;
			continue;
		}
		const verdict = verdictOf(line.trimStart().replace(/^- /, ""));
		if (verdict === undefined) kept.push(line);
		else if (verdict === false) kept.push(`${line.slice(0, line.indexOf("if:"))}if: false`);
		else if (line.trimStart().startsWith("- ")) dashColumn = line.indexOf("- ");
	}
	return kept.join("\n");
}

/** `true` or `false` for a line that is a constant `if:`, `undefined` for any other line. */
function verdictOf(line: string): boolean | undefined {
	if (!line.startsWith("if: ${{ ") || !line.endsWith(" }}")) return undefined;
	const inner = line.slice("if: ${{ ".length, -" }}".length);
	for (const op of [" == ", " != "]) {
		const parts = inner.split(op);
		if (parts.length !== 2 || !LITERAL.test(parts[0]) || !LITERAL.test(parts[1])) continue;
		const quoted = [parts[0], parts[1]].map((side) => side.startsWith("'"));
		if (quoted[0] !== quoted[1]) return undefined;
		return (parts[0] === parts[1]) === (op === " == ");
	}
	return undefined;
}
