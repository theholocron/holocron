import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { format, type Options, resolveConfig } from "prettier";

import { emitSet } from "./emit.ts";
import { type ExtractedSet, extractSet } from "./extract.ts";
import { writeDemoSource } from "./fixtures/demo-font.ts";

/** The options of {@link generate}. */
export interface GenerateOptions {
	/** The folder that holds the sets: one `ss-<name>/webfonts/ss-<name>.{svg,css}` folder each. */
	source: string;
	/** The folder the generated sets are written into: one folder per set. */
	out: string;
	/** Only these set ids (`standard`). Every set found when omitted. */
	only?: string[];
	/** The import path of the `icon-sets` module from a generated set's folder. Defaults to `../../icon-sets`. */
	setsModule?: string;
}

/** What {@link generate} did to one set. */
export interface SetReport {
	/** The set's id. */
	id: string;
	/** How many icons were written. */
	icons: number;
	/** How many other names the stylesheet gave them. */
	aliases: number;
	/** Names the stylesheet gives that no glyph answers to. */
	unmatched: string[];
	/** The font's units per em. */
	unitsPerEm: number;
}

/** Summarises an extracted set for the log. */
export function reportOf(set: ExtractedSet): SetReport {
	return {
		aliases: Object.keys(set.aliases).length,
		icons: set.icons.length,
		id: set.id,
		unitsPerEm: set.unitsPerEm,
		unmatched: set.unmatched,
	};
}

/**
 * The repository's Prettier options, resolved from a file in `src/` (not from the output folder, which may be a
 * temporary one). Generated TypeScript is written already formatted, so the formatter has nothing to rewrite.
 */
async function prettierOptions(): Promise<Options> {
	// No config file resolves to `null`, and spreading it leaves the defaults.
	return { ...(await resolveConfig(join(import.meta.dirname, "..", "src", "generated.ts"))) };
}

/**
 * Reads every Symbolset font under `source` and writes its sprite, names and outlines under `out`.
 *
 * The source is read, never copied: nothing under `source` reaches `out` except the outlines of the named glyphs.
 *
 * @throws when `source` holds no set, or a set lacks its `.svg` or `.css`.
 */
export async function generate(options: GenerateOptions): Promise<SetReport[]> {
	const { source, out, only, setsModule = "../../icon-sets" } = options;
	const entries = await readdir(source, { withFileTypes: true });
	const folders = entries
		.filter((entry) => entry.isDirectory() && entry.name.startsWith("ss-"))
		.map((entry) => entry.name)
		.filter((folder) => !only || only.includes(folder.slice(3)))
		.sort();

	if (folders.length === 0) {
		throw new Error(`No Symbolset sets (ss-*/webfonts/ss-*.svg) found in ${source}.`);
	}

	const reports: SetReport[] = [];
	const formatting = await prettierOptions();

	for (const folder of folders) {
		const id = folder.slice(3);
		const base = join(source, folder, "webfonts", folder);
		const [svg, css] = await Promise.all([readFile(`${base}.svg`, "utf8"), readFile(`${base}.css`, "utf8")]);
		const set = extractSet(id, svg, css);
		const target = join(out, id);

		await rm(target, { force: true, recursive: true });
		await mkdir(target, { recursive: true });

		for (const [file, text] of Object.entries(emitSet(set, { setsModule }))) {
			await writeFile(
				join(target, file),
				file.endsWith(".ts") ? await format(text, { ...formatting, filepath: join(target, file) }) : text
			);
		}

		reports.push(reportOf(set));
	}

	return reports;
}

/**
 * Generates the synthetic `demo` set (see `fixtures/demo-font.ts`) into `out`. It is what `src/fixtures` holds, so the
 * components, the stories and CI need none of the licensed fonts.
 */
export async function generateDemo(out: string): Promise<SetReport[]> {
	const source = await mkdtemp(join(tmpdir(), "icons-demo-"));

	try {
		await writeDemoSource(source);

		return await generate({ out, source });
	} finally {
		await rm(source, { force: true, recursive: true });
	}
}
