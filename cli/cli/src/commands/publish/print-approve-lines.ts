import type { PublishPrint, PublishReport } from "./publish.type.js";

/** One `npm stage approve <id>` line per staged package, and where to find the same stages on npmjs.com. */
export function printApproveLines(print: PublishPrint, staged: NonNullable<PublishReport["staged"]>): void {
	for (const s of staged) print(`    npm stage approve ${s.id}`);
	print("  or on npmjs.com, the Staged Packages tab of each package (under its settings):");
	for (const s of staged) print(`    https://www.npmjs.com/package/${s.name}/access`);
}
