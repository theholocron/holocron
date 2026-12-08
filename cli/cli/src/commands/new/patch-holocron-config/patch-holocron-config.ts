import type { HolocronConfigOptions } from "../new.type.js";

const PROVIDERS = "...preset.providers";
const PROPERTIES = "...preset.repo?.properties,";

/**
 * Sets the repo-specific fields of a template's own `holocron.config.ts` and leaves the rest (the tasks, the
 * providers, the teams) as the template wrote them. Every template lays these fields out the same way, one per
 * line at a fixed indent, so each is found by its line; a field the file does not have is an error that names it,
 * never a silent skip.
 */
export function patchHolocronConfig(source: string, opts: HolocronConfigOptions): string {
	let out = source;
	const org = opts.org ?? "theholocron";

	if (opts.description !== undefined) out = setLine(out, "\t", "description", JSON.stringify(opts.description));
	if (opts.homepage !== undefined) out = setLine(out, "\t", "homepage", JSON.stringify(opts.homepage));

	out = setLine(out, "\t\t", "name", JSON.stringify(`${org}/${opts.name}`));
	if (opts.topics?.length) out = setLine(out, "\t\t", "topics", list("\t\t", "topics", opts.topics));
	if (opts.protection && opts.protection !== "strict") {
		out = setOrInsert(out, "\t\t", "protection", JSON.stringify(opts.protection), "name");
	}

	const properties: Array<[string, string]> = [];
	if (opts.openSource !== undefined) properties.push(["open_source", String(opts.openSource)]);
	if (opts.usesExternalPackages !== undefined) {
		properties.push(["uses_external_packages", String(opts.usesExternalPackages)]);
	}
	if (opts.runtimeEnvironment && opts.runtimeEnvironment !== "node") {
		properties.push(["runtime_environment", JSON.stringify(opts.runtimeEnvironment)]);
	}
	// A template with no `properties` block of its own (`react`, `nextjs`) gets one that spreads the preset's.
	if (properties.length && !source.includes(`\t\t\t${PROPERTIES}`)) {
		out = insertAfter(out, "\t\t", "...preset.repo,", `\t\tproperties: {\n\t\t\t${PROPERTIES}\n\t\t},`);
	}
	for (const [key, value] of properties) {
		out = setOrInsert(out, "\t\t\t", key, value, PROPERTIES);
	}

	if (opts.vaultProvider === "doppler") {
		const project = JSON.stringify(opts.vaultProject ?? opts.name);
		const config = JSON.stringify(opts.vaultConfig ?? "dev");
		out = setOrInsert(out, "\t\t", "vault", `["doppler", { project: ${project}, config: ${config} }]`, PROVIDERS);
	} else if (opts.vaultProvider === "1password") {
		const vault = JSON.stringify(opts.vaultProject ?? opts.name);
		out = setOrInsert(out, "\t\t", "vault", `["1password", { vault: ${vault} }]`, PROVIDERS);
	} else if (opts.vaultProvider === "infisical") {
		const project = JSON.stringify(opts.vaultProject ?? opts.name);
		out = setOrInsert(out, "\t\t", "vault", `["infisical", { project: ${project} }]`, PROVIDERS);
	}
	if (opts.deploymentProvider === "vercel") {
		out = setOrInsert(out, "\t\t", "deployment", `"vercel"`, PROVIDERS);
	}

	if (opts.agent === "none") out = removeLine(out, "agent");
	else if (opts.agent) out = setOrAppend(out, "agent", JSON.stringify(opts.agent));
	if (opts.skills?.length) out = setOrAppend(out, "skills", list("\t", "skills", opts.skills));

	return out;
}

/** The columns Prettier wraps at (`@theholocron/prettier-config`), a tab counting as four. */
const PRINT_WIDTH = 120;
const TAB_WIDTH = 4;

/**
 * A list of strings the way Prettier lays it out, so a repo made with `--topics` or `--skills` passes its own `format`
 * check: `["a", "b"]` on the field's line, or one item a line when that line would pass the print width.
 */
function list(indent: string, key: string, values: readonly string[]): string {
	const items = values.map((value) => JSON.stringify(value));
	const line = `${key}: [${items.join(", ")}],`;
	if (indent.length * TAB_WIDTH + line.length <= PRINT_WIDTH) return `[${items.join(", ")}]`;
	return `[\n${items.map((item) => `${indent}\t${item},`).join("\n")}\n${indent}]`;
}

const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The line `<indent><key>: ...,` of the file. */
function lineOf(source: string, indent: string, key: string): RegExpExecArray | null {
	return new RegExp(`^${indent}${escape(key)}: .*,$`, "m").exec(source);
}

function missing(key: string): Error {
	return new Error(`cannot find \`${key}\` in the template's holocron.config.ts`);
}

function replaceAt(source: string, found: RegExpExecArray, text: string): string {
	return source.slice(0, found.index) + text + source.slice(found.index + found[0].length);
}

function setLine(source: string, indent: string, key: string, value: string): string {
	const found = lineOf(source, indent, key);
	if (!found) throw missing(key);
	return replaceAt(source, found, `${indent}${key}: ${value},`);
}

/** Sets the line when the file has it, else puts it after the line that starts with `anchor`. */
function setOrInsert(source: string, indent: string, key: string, value: string, anchor: string): string {
	const found = lineOf(source, indent, key);
	if (found) return replaceAt(source, found, `${indent}${key}: ${value},`);
	return insertAfter(source, indent, anchor, `${indent}${key}: ${value},`);
}

/** Puts `text` on a new line after the line that starts with `anchor`. */
function insertAfter(source: string, indent: string, anchor: string, text: string): string {
	const after = new RegExp(`^${indent}${escape(anchor)}.*$`, "m").exec(source);
	if (!after) throw missing(anchor);
	return replaceAt(source, after, `${after[0]}\n${text}`);
}

function removeLine(source: string, key: string): string {
	const found = lineOf(source, "\t", key);
	return found ? source.replace(`${found[0]}\n`, "") : source;
}

/** A top-level key: set when the file has it, else added before the closing `});`. */
function setOrAppend(source: string, key: string, value: string): string {
	const found = lineOf(source, "\t", key);
	if (found) return replaceAt(source, found, `\t${key}: ${value},`);
	const end = source.lastIndexOf("\n});");
	if (end === -1)
		throw new Error(`cannot find the closing \`});\` of the template's holocron.config.ts to add \`${key}\``);
	return `${source.slice(0, end)}\n\t${key}: ${value},${source.slice(end)}`;
}
