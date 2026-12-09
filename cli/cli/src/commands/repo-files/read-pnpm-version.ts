import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * The pnpm version `package.json`'s `packageManager` names (`pnpm@10.34.4+sha512...` is `10.34.4`), or `undefined` when
 * the file, the field or a pnpm entry is missing, so a generated file falls back to the latest pnpm.
 */
export function readPnpmVersion(repoRoot: string): string | undefined {
	try {
		const pkg = JSON.parse(readFileSync(join(repoRoot, "package.json"), "utf8")) as { packageManager?: unknown };
		const match = typeof pkg.packageManager === "string" ? /^pnpm@(\d+\.\d+\.\d+)/.exec(pkg.packageManager) : null;
		return match?.[1];
	} catch {
		return undefined;
	}
}
