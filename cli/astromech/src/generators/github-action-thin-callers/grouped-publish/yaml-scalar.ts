/**
 * A value as a YAML scalar for a `with:` entry. Bare `[` and `{` would parse as
 * sequence and mapping nodes, so values that start with one (JSON) are single-quoted
 * and stay strings; a `'` inside is doubled, which is how YAML escapes it in single quotes.
 * A value YAML would read as something else, or not read at all (a shell command such as `echo "a: b"`, a ` #`, a line
 * break, a leading `&`, `*`, `!`, `|`, `>`, a quote, `%`, `@` or a backtick), is double-quoted.
 */
export function yamlScalar(value: unknown): string {
	if (value === true) return "true";
	if (value === false) return "false";
	const text = String(value);
	if (text.startsWith("[") || text.startsWith("{")) return `'${text.replaceAll("'", "''")}'`;
	return /^[&*!|>'"%@`]|: |:$| #|\n/.test(text) ? JSON.stringify(text) : text;
}
