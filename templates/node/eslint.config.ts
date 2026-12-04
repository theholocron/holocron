import { fileURLToPath } from "node:url";

import { library } from "@theholocron/eslint-config/bundles/library";
import type { Linter } from "eslint";

const config = [
	...library(),
	{ languageOptions: { parserOptions: { tsconfigRootDir: fileURLToPath(new URL(".", import.meta.url)) } } },
	{ ignores: ["dist/**", "coverage/**", "docs/**"] },
] satisfies Linter.Config[];

export default config;
