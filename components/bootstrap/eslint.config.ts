import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { nextApp } from "@theholocron/eslint-config/bundles/next-app";
import { cypress } from "@theholocron/eslint-config/cypress";
import type { Linter } from "eslint";

/**
 * @see https://eslint.org/docs/latest/use/configure/
 */
const config: Linter.Config[] = [
	...nextApp(),
	...cypress(),
	{
		languageOptions: { parserOptions: { tsconfigRootDir: dirname(fileURLToPath(import.meta.url)) } },
		settings: { react: { version: "19" } },
		rules: { "react/react-in-jsx-scope": "off" },
	},
	{ ignores: ["dist/**", "coverage/**", ".next/**", "docs/**", "public/**"] },
];

export default config;
