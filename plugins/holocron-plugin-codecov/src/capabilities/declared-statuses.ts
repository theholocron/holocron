/** One status block of `codecov.yml`'s `coverage.status.<kind>`: its name and whether it is informational. */
export interface DeclaredStatus {
	/** The key under `project` or `patch`: `default` posts as the bare context, any other name as `codecov/<kind>/<name>`. */
	name: string;
	/** `informational: true`: the status posts but never fails, so it cannot gate a merge. */
	informational: boolean;
}

/** What `codecov.yml` says about each kind: a list of blocks, or `"off"` when the kind is switched off. Absent: not mentioned. */
export interface DeclaredStatuses {
	project?: DeclaredStatus[] | "off";
	patch?: DeclaredStatus[] | "off";
}

const indentOf = (line: string): number => line.length - line.trimStart().length;

/** The lines of `text` that carry content (no blank lines, no comment lines), with trailing comments cut. */
function contentLines(text: string): string[] {
	return text
		.split(/\r?\n/)
		.map((line) => {
			const hash = line.search(/[ \t]#/);
			return (hash < 0 ? line : line.slice(0, hash)).trimEnd();
		})
		.filter((line) => line.trim() !== "" && !line.trimStart().startsWith("#"));
}

/** The lines nested under `lines[index]`: every following line indented deeper than it. */
function childrenOf(lines: string[], index: number): string[] {
	const parent = indentOf(lines[index]!);
	const out: string[] = [];
	for (let i = index + 1; i < lines.length; i++) {
		if (indentOf(lines[i]!) <= parent) break;
		out.push(lines[i]!);
	}
	return out;
}

function keyOf(line: string): { key: string; value: string } | undefined {
	const colon = line.indexOf(":");
	if (colon < 0) return undefined;
	const key = line
		.slice(0, colon)
		.trim()
		.replace(/^["']|["']$/g, "");
	if (key === "" || key.startsWith("-")) return undefined;
	return { key, value: line.slice(colon + 1).trim() };
}

/** The keys of a block at its own first indent, each with the lines nested below it. */
function entriesOf(lines: string[]): { key: string; value: string; body: string[] }[] {
	if (lines.length === 0) return [];
	const indent = indentOf(lines[0]!);
	const entries: { key: string; value: string; body: string[] }[] = [];
	for (let i = 0; i < lines.length; i++) {
		if (indentOf(lines[i]!) !== indent) continue;
		const parsed = keyOf(lines[i]!);
		if (parsed) entries.push({ ...parsed, body: childrenOf(lines, i) });
	}
	return entries;
}

function declaredKind(entry: { value: string; body: string[] }): DeclaredStatus[] | "off" {
	if (entry.body.length === 0)
		return /^(off|false|no)$/i.test(entry.value) ? "off" : [{ name: "default", informational: false }];
	return entriesOf(entry.body).map((block) => ({
		name: block.key,
		informational: block.body.some((line) => /^\s*informational:\s*(true|yes)\s*$/i.test(line)),
	}));
}

/**
 * Reads which statuses `codecov.yml` declares under `coverage.status` (`project` and `patch`), from the text alone, so
 * the plugin needs no YAML library and stays offline. `undefined` when the file declares neither kind (or has no
 * `coverage.status`), which means Codecov's own defaults apply. It does not read `component_management` statuses.
 */
export function declaredStatuses(yaml: string): DeclaredStatuses | undefined {
	const lines = contentLines(yaml);
	const coverage = lines.findIndex((line) => /^coverage:\s*$/.test(line));
	if (coverage < 0) return undefined;
	const status = entriesOf(childrenOf(lines, coverage)).find((entry) => entry.key === "status");
	if (!status) return undefined;
	const result: DeclaredStatuses = {};
	for (const entry of entriesOf(status.body)) {
		if (entry.key === "project" || entry.key === "patch") result[entry.key] = declaredKind(entry);
	}
	return result.project === undefined && result.patch === undefined ? undefined : result;
}
