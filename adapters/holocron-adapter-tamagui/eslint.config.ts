import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { reactApp } from "@theholocron/eslint-config/bundles/react-app";
import type { Linter } from "eslint";

/**
 * @see https://eslint.org/docs/latest/use/configure/
 */
const config: Linter.Config[] = [
	...reactApp(),
	{
		languageOptions: { parserOptions: { tsconfigRootDir: dirname(fileURLToPath(import.meta.url)) } },
		settings: { react: { version: "19" } },
		rules: { "react/react-in-jsx-scope": "off" },
	},
	// `exports` points at `src/` for the workspace and `publishConfig.exports` at `dist/` for the tarball (`pnpm pack`
	// applies it), so the entry points the rule sees are not the ones that are published.
	{ files: ["package.json"], rules: { "package-json/prefer-files-field": "off" } },
	{ ignores: ["dist/**", "coverage/**"] },
];

export default config;
