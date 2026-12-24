import { fileURLToPath } from "node:url";

import { nodeApp } from "@theholocron/eslint-config/bundles/node-app";
import type { Linter } from "eslint";

const config = [
	...nodeApp(),
	{ languageOptions: { parserOptions: { tsconfigRootDir: fileURLToPath(new URL(".", import.meta.url)) } } },
	{ ignores: ["dist/**", "coverage/**", "docs/**"] },
] satisfies Linter.Config[];

export default config;
