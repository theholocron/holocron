/**
 * One standalone workflow made of a thin caller and the reusable it calls (`inline: true` on a task, #3368).
 *
 * GitHub passes a reusable workflow of another organization no secrets: `secrets: inherit` carries nothing there, and the
 * called job's own `environment:` secrets arrive empty. A repository outside the organization therefore runs the
 * reusable's jobs in a workflow of its own, where its repository and Environment secrets are the job's. The result has the
 * caller's name, `run-name` and triggers; the reusable's jobs, with each `inputs.<name>` replaced by what the caller's
 * `with:` gave it (else the input's default); and the caller job's `if:` on the jobs that wait for no other job. The
 * steps keep calling Holocron's composite actions, which work across organizations.
 *
 * Text, not a YAML parse: the caller and the reusables are generated and formatted the same way, and astromech is bundled
 * into Sentinel, which has a size limit.
 *
 * @param caller - The thin caller the task would have written (one job that `uses:` a reusable).
 * @param reusable - The reusable workflow's text.
 * @param reusableFile - The reusable's file name, for the note and the errors.
 * @throws When the caller has more than one job, or the reusable calls another workflow or a local action.
 */
export function inlineWorkflow(caller: string, reusable: string, reusableFile: string): string {
	const parts = splitCaller(caller, reusableFile);
	const inputs = reusableInputs(reusable);
	const body = reusable.slice(reusable.search(/^jobs:\n/m));
	if (/^\s+(?:- )?uses: (\.\/|[^\s]+\/\.github\/workflows\/)/m.test(body)) {
		throw new Error(`inline: ${reusableFile} calls another workflow or a local action, which cannot be inlined`);
	}
	const values = new Map<string, Value>();
	for (const [name, fallback] of inputs) values.set(name, parseValue(parts.with.get(name) ?? fallback));
	for (const name of parts.with.keys()) {
		if (!inputs.has(name)) throw new Error(`inline: ${reusableFile} has no input "${name}"`);
	}
	const jobs = splitJobs(substitute(body, values));
	const rooted = jobs.map((job) => (/^ {4}needs:/m.test(job.text) ? job.text : withIf(job.text, parts.jobIf)));

	// A top-level `permissions` or `concurrency` of the reusable stays; otherwise the caller's applies to the jobs.
	const reusableHas = (key: string): boolean => new RegExp(`^${key}:`, "m").test(reusable);
	const sections = [
		parts.top["name"],
		parts.top["run-name"],
		parts.top["on"],
		reusableHas("permissions") ? undefined : parts.top["permissions"],
		reusableHas("concurrency") ? undefined : parts.top["concurrency"],
		`# Inlined from ${reusableFile} (\`inline: true\`): the jobs run here, so this repository's own secrets and Environments are theirs.`,
		"jobs:\n" + rooted.join("\n"),
	];
	return (
		sections
			.filter((section) => section !== undefined && section !== "")
			.join("\n\n")
			.trimEnd() + "\n"
	);
}

/** An input's value: a string or number or boolean literal, or an expression of the calling workflow. */
type Value = { kind: "expr"; text: string } | { kind: "literal"; raw: string; expr: string };

interface CallerParts {
	/** The top-level blocks by key (`name`, `run-name`, `on`, `permissions`, `concurrency`), each with its comments and trailing newline cut. */
	top: Record<string, string>;
	/** The caller job's `with:` entries, raw. */
	with: Map<string, string>;
	/** The caller job's `if:` expression with no `${{ }}`, if any. */
	jobIf: string | undefined;
}

function splitCaller(caller: string, reusableFile: string): CallerParts {
	const at = caller.search(/^jobs:\n/m);
	const head = caller.slice(0, at);
	const jobsText = caller.slice(at + "jobs:\n".length);
	if ((jobsText.match(/^ {2}[A-Za-z0-9_-]+:\s*$/gm) ?? []).length !== 1) {
		throw new Error(`inline: the caller of ${reusableFile} has more than one job`);
	}
	const top: Record<string, string> = {};
	for (const block of head.split(/\n(?=[a-z-]+:|#)/)) {
		const key = /^([a-z-]+):/.exec(block)?.[1];
		if (key) top[key] = block.trimEnd();
	}
	const withEntries = new Map<string, string>();
	const withBlock = /^ {4}with:\n((?: {6}[^\n]*\n?)+)/m.exec(jobsText)?.[1] ?? "";
	for (const line of withBlock.split("\n")) {
		const entry = /^ {6}([A-Za-z0-9_-]+): (.*)$/.exec(line);
		if (entry) withEntries.set(entry[1], entry[2]);
	}
	const jobIf = /^ {4}if: (.*)$/m.exec(jobsText)?.[1];
	return { top, with: withEntries, jobIf: jobIf === undefined ? undefined : stripExpression(jobIf) };
}

/** The reusable's `workflow_call` inputs: each name with its default, raw (an empty string when it has none). */
function reusableInputs(reusable: string): Map<string, string> {
	const inputs = new Map<string, string>();
	const block = /^ {4}inputs:\n((?: {6,}[^\n]*\n|\n)+)/m.exec(reusable)?.[1] ?? "";
	for (const match of block.matchAll(/^ {6}([A-Za-z0-9_-]+):\n((?: {8,}[^\n]*\n?)*)/gm)) {
		inputs.set(match[1], /^ {8}default: (.*)$/m.exec(match[2])?.[1] ?? '""');
	}
	return inputs;
}

function stripExpression(text: string): string {
	const trimmed = text.trim();
	const inner = /^\$\{\{\s*([\s\S]*?)\s*\}\}$/.exec(trimmed);
	return inner ? inner[1] : trimmed;
}

function parseValue(raw: string): Value {
	const text = raw.trim();
	if (text.startsWith("${{")) return { kind: "expr", text: stripExpression(text) };
	const unquoted = /^(["'])([\s\S]*)\1$/.exec(text);
	// A YAML single-quoted scalar writes a quote as two; a double-quoted one escapes it and the backslash.
	const literal = !unquoted
		? text
		: unquoted[1] === "'"
			? unquoted[2].replace(/''/g, "'")
			: unquoted[2].replace(/\\(["\\])/g, "$1");
	const expr =
		/^(true|false|-?\d+(\.\d+)?)$/.test(literal) && !unquoted ? literal : `'${literal.replace(/'/g, "''")}'`;
	return { kind: "literal", raw: literal, expr };
}

/** Replaces `inputs.<name>` in every `${{ }}` of the text; a whole expression that is one plain literal becomes the text itself. */
function substitute(text: string, values: Map<string, Value>): string {
	return text.replace(/\$\{\{\s*([\s\S]*?)\s*\}\}/g, (whole, expression: string) => {
		const only = /^inputs\.([A-Za-z0-9_-]+)$/.exec(expression)?.[1];
		const value = only === undefined ? undefined : values.get(only);
		if (value?.kind === "literal" && /^[A-Za-z0-9._/ -]+$/.test(value.raw)) return value.raw;
		return whole.replace(/\binputs\.([A-Za-z0-9_-]+)/g, (token: string, name: string) => {
			const found = values.get(name);
			if (!found) return token;
			return found.kind === "expr"
				? /^[A-Za-z0-9_.-]+$/.test(found.text)
					? found.text
					: `(${found.text})`
				: found.expr;
		});
	});
}

interface Job {
	text: string;
}

/** The jobs of the text that begins with `jobs:`, each from its `  <id>:` line to the next job, with the text before them dropped. */
function splitJobs(body: string): Job[] {
	const rest = body.slice("jobs:\n".length);
	return rest
		.split(/\n(?= {2}[A-Za-z0-9_-]+:\s*\n)/)
		.map((text) => ({ text: text.endsWith("\n") ? text : `${text}\n` }));
}

/** The job with `if` put on it: an existing `if:` of its own is kept as the second half of an `&&`. */
function withIf(job: string, callerIf: string | undefined): string {
	if (callerIf === undefined) return job;
	const own = /^ {4}if: (.*)$/m.exec(job);
	if (own) {
		return job.replace(own[0], `    if: \${{ (${callerIf}) && (${stripExpression(own[1])}) }}`);
	}
	return job.replace(/^( {2}[A-Za-z0-9_-]+:\n)((?: {4}name: [^\n]*\n)?)/, `$1$2    if: \${{ ${callerIf} }}\n`);
}
