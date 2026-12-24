import { fixupConfigRules } from "@eslint/compat";
import type { Linter } from "eslint";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";

/**
 * ESLint rules for React: the recommended and JSX-runtime sets, applied to every script file; the React version is
 * detected from the installed package, and the Rules of Hooks run (`rules-of-hooks` as an error, `exhaustive-deps` as a
 * warning). The React Compiler rules of `eslint-plugin-react-hooks` are not turned on.
 */
export function reactConfig(): Linter.FlatConfig[] {
	const files = ["**/*.{js,jsx,ts,tsx,mjs,cjs}"];
	return [
		...fixupConfigRules([react.configs.flat.recommended!, react.configs.flat["jsx-runtime"]!]).map((config) => ({
			...config,
			files,
		})),
		{
			name: "@theholocron/react-hooks",
			files,
			plugins: { "react-hooks": reactHooks as never },
			rules: {
				"react-hooks/rules-of-hooks": "error",
				"react-hooks/exhaustive-deps": "warn",
			},
			settings: { react: { version: "detect" } },
		},
	];
}

export { reactConfig as react };
