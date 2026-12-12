import { library } from "@theholocron/eslint-config/bundles/library";
import type { Linter } from "eslint";

/**
 * @see https://eslint.org/docs/latest/use/configure/
 */
const config: Linter.Config[] = [
	...library(),
	// The generator runs on a maintainer's machine, not in a consumer's: it may use what the repo's Node (`.node-version`) has.
	{ files: ["scripts/**"], rules: { "n/no-unsupported-features/node-builtins": "off" } },
	{ ignores: ["src/generated/**", "src/fixtures/**", "dist/**", "coverage/**"] },
];

export default config;
