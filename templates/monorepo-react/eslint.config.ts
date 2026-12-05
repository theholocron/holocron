import { fileURLToPath } from "node:url";

import { library } from "@theholocron/eslint-config/bundles/library";
import type { Linter } from "eslint";
import globals from "globals";

const config = [
	...library(),
	{ languageOptions: { parserOptions: { tsconfigRootDir: fileURLToPath(new URL(".", import.meta.url)) } } },
	{
		files: ["**/*.cjs"],
		languageOptions: { sourceType: "commonjs", globals: globals.commonjs },
		rules: { "n/no-unpublished-require": "off" },
	},
	{ ignores: ["docs/**", "packages/**", "**/dist/**", "**/coverage/**"] },
] satisfies Linter.Config[];

export default config;
