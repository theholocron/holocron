import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { library } from "@theholocron/eslint-config/bundles/library";
import type { Linter } from "eslint";

/**
 * @see https://eslint.org/docs/latest/use/configure/
 */
const config: Linter.Config[] = [
	...library(),
	{ languageOptions: { parserOptions: { tsconfigRootDir: dirname(fileURLToPath(import.meta.url)) } } },
	// `exports` points at `src/` for the workspace and `publishConfig.exports` at `dist/` for the tarball (`pnpm pack`
	// applies it), so the entry point the rule sees is not the one that is published.
	{ files: ["package.json"], rules: { "package-json/prefer-files-field": "off" } },
	{ ignores: ["dist/**", "coverage/**"] },
];

export default config;
