import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

import { generate, generateDemo } from "./generate.ts";

const USAGE = [
	"Usage: pnpm generate [--source <dir>] [--out <dir>] [--set <id>...]",
	"",
	"Reads the Symbolset icon fonts and writes a sprite, the names and one component per icon for each set.",
	"",
	"--source  the folder that holds the ss-* sets. Default: $SYMBOLSET_SOURCE, then ~/Downloads/symbolset",
	"--out     the folder to write to. Default: src/generated (committed; see the README)",
	"--set     only this set id (standard, pika, ...); repeat it for more",
	"--fixture generate the synthetic demo set instead (what src/fixtures holds)",
].join("\n");

const { values } = parseArgs({
	options: {
		help: { short: "h", type: "boolean" },
		fixture: { type: "boolean" },
		out: { type: "string" },
		set: { multiple: true, type: "string" },
		source: { type: "string" },
	},
});

if (values.help) {
	console.log(USAGE);
} else {
	const source = resolve(
		values.source ?? process.env["SYMBOLSET_SOURCE"] ?? join(homedir(), "Downloads", "symbolset")
	);
	const out = resolve(values.out ?? "src/generated");
	const reports = values.fixture ? await generateDemo(out) : await generate({ only: values.set, out, source });

	for (const report of reports) {
		const note = report.unmatched.length > 0 ? ` (no glyph for: ${report.unmatched.join(", ")})` : "";

		console.log(`${report.id}: ${report.icons} icons, ${report.aliases} aliases${note}`);
	}

	console.log(
		`${reports.reduce((sum, report) => sum + report.icons, 0)} icons in ${reports.length} sets, written to ${out}`
	);
}
