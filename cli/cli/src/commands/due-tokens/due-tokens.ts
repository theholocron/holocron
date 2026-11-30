import type { CheckRow } from "@theholocron/kyber/ui";

import { ROTATION_LABELS } from "../token-rotation/index.js";
import type { DueToken } from "./due-tokens.type.js";

/** `tokens:<layer>:<provider>:<envName>`, the id `doctor tokens` gives each token's row. */
const ROW_ID = /^tokens:([^:]+):([^:]+):(.+)$/;

/**
 * The tokens `holocron doctor tokens` reports as due, found from its rows: a failing row with a problem that starts
 * with a rotation label (`expiry:` or `age:`, the labels `tokenRotationRows()` writes). A token that fails only for a
 * permission it must not have, or lacks, is not due, and a token the layer does not hold has no rotation problem.
 *
 * @param rows - The rows `runDoctorTokens()` returned.
 * @param layers - Only the tokens held in these layers; left out, every layer.
 */
export function dueTokens(rows: readonly CheckRow[], layers?: readonly string[]): DueToken[] {
	const due: DueToken[] = [];
	for (const row of rows) {
		const match = ROW_ID.exec(row.id);
		if (row.status !== "fail" || !match) continue;
		const [, layer, provider, envName] = match as unknown as [string, string, string, string];
		if (layers && layers.length > 0 && !layers.includes(layer)) continue;
		const problems = row.problems.filter((p) => ROTATION_LABELS.some((label) => p.startsWith(`${label}:`)));
		if (problems.length > 0) due.push({ layer, provider, envName, problems });
	}
	return due;
}
