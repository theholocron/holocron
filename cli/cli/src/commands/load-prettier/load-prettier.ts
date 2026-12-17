import { createRequire } from "node:module";
import { join } from "node:path";

import type { PrettierApi } from "./load-prettier.type.js";

/**
 * The Prettier the repo at `root` resolves (its own `node_modules`, the one its `prettier --check` runs), or `null` when
 * there is none or it cannot be loaded. The CLI carries no Prettier of its own: formatting a generated file with a
 * different version than the repo's would give a result its check can still reject.
 */
export function loadPrettier(root: string): PrettierApi | null {
	try {
		const api = createRequire(join(root, "package.json"))("prettier") as Partial<PrettierApi>;
		if (
			typeof api.format === "function" &&
			typeof api.resolveConfig === "function" &&
			typeof api.getFileInfo === "function"
		) {
			return api as PrettierApi;
		}
		return null;
	} catch {
		return null;
	}
}
