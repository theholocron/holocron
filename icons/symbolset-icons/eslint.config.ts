import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { library } from "@theholocron/eslint-config/bundles/library";
import type { Linter } from "eslint";

/**
 * @see https://eslint.org/docs/latest/use/configure/
 */
const config: Linter.Config[] = [
	...library(),
	// ESLint picks the nearest config per file, so a run that also lints another package (the pre-commit hook passes every
	// staged file) sees several tsconfig directories; without a root here the type-aware parser cannot tell which is this one.
	{ languageOptions: { parserOptions: { tsconfigRootDir: dirname(fileURLToPath(import.meta.url)) } } },
	// The generator runs on a maintainer's machine, not in a consumer's: it may use what the repo's Node (`.node-version`) has.
	{ files: ["scripts/**"], rules: { "n/no-unsupported-features/node-builtins": "off" } },
	{ ignores: ["src/generated/**", "dist/**", "coverage/**"] },
];

export default config;
