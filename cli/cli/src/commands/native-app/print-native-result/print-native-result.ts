import { type CheckRow, printCheckRows, printCheckSummary, style, summariseChecks } from "@theholocron/kyber/ui";

import type { NativeResult } from "../../../plugin/index.js";

/**
 * Prints what a `native` command did the way every command does: the commands that ran (dimmed), then one row for the app
 * and the closing count. `skip` is a row of its own and not a failure.
 *
 * @param print - Where the lines go.
 * @param name - The app's name.
 * @param outcome - What the provider answered.
 */
export function printNativeResult(print: (line: string) => void, name: string, outcome: NativeResult): void {
	for (const command of outcome.commands) print(style.dim(`  $ ${command}`));
	const rows: CheckRow[] = [{ id: name, title: name, status: outcome.status, detail: outcome.message, problems: [] }];
	printCheckRows(rows, print);
	printCheckSummary(summariseChecks(rows), print);
}
