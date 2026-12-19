import { stringifyJson } from "@theholocron/json-utils";

import { catalogReference } from "../catalog-reference/index.js";
import { PRETTIER_PACKAGE } from "../prettier-config.type.js";
import type { EnsurePrettierConfigResult } from "./ensure-prettier-config.type.js";

/** The range written when no catalog of the workspace lists the package (the configs group's current major). */
const DEFAULT_PRETTIER_CONFIG_VERSION = "^9.0.0";

/**
 * Adds `"prettier": "@theholocron/prettier-config"` and the package in `devDependencies` to a root `package.json`.
 * The caller has found that the repo has no Prettier config at all; this never replaces a `prettier` key, and an
 * existing `devDependencies` entry is kept. The dependency is the catalog's reference when the workspace lists the
 * package (`holocron` catalog first), else a plain range. Idempotent.
 */
export function ensurePrettierConfig(packageJson: string, workspaceYaml: string): EnsurePrettierConfigResult {
	const pkg = JSON.parse(packageJson) as { prettier?: unknown; devDependencies?: Record<string, string> };
	if (pkg.prettier !== undefined) return { content: packageJson, changed: false };
	const devDependencies = {
		...pkg.devDependencies,
		[PRETTIER_PACKAGE]:
			pkg.devDependencies?.[PRETTIER_PACKAGE] ??
			catalogReference(workspaceYaml, PRETTIER_PACKAGE) ??
			DEFAULT_PRETTIER_CONFIG_VERSION,
	};
	const sorted = Object.fromEntries(Object.entries(devDependencies).sort(([a], [b]) => a.localeCompare(b)));
	return {
		content: stringifyJson({ ...pkg, prettier: PRETTIER_PACKAGE, devDependencies: sorted }, { like: packageJson }),
		changed: true,
	};
}
