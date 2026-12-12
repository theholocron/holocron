import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { reactApp } from "@theholocron/eslint-config/bundles/react-app";
import { cypress } from "@theholocron/eslint-config/cypress";
import type { Linter } from "eslint";

/**
 * @see https://eslint.org/docs/latest/use/configure/
 */
const config: Linter.Config[] = [
	...reactApp(),
	...cypress(),
	{
		languageOptions: { parserOptions: { tsconfigRootDir: dirname(fileURLToPath(import.meta.url)) } },
		settings: { react: { version: "19" } },
		rules: { "react/react-in-jsx-scope": "off" },
	},
	{ ignores: ["src/generated/**", "src/fixtures/**", "dist/**", "coverage/**", ".next/**", "docs/**", "public/**"] },
];

export default config;
