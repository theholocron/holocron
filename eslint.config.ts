import { fileURLToPath } from "node:url";

import { library } from "@theholocron/eslint-config/bundles/library";
import { vitest } from "@theholocron/eslint-config/vitest";
import type { Linter } from "eslint";

/**
 * The `package.json` rules the shareable `configs/*` packages turn off: they configure tools their consumers install,
 * so those peers are optional and not installed for the package's own tests. A package's own `eslint.config.ts`
 * re-bases the root config to its folder, so it applies these to `package.json` itself.
 */
export const configPackageJsonRules = {
	"package-json/peer-dependencies-as-dev-dependencies": "off",
	"package-json/prefer-files-field": "off",
} as const satisfies Linter.RulesRecord;

/**
 * A plugin's source reads the environment through `@theholocron/env-utils/lookup` (`createEnvLookup`, `firstEnv`) or,
 * for a value the `credentials` providers may hold, `resolveValue` from `@theholocron/cli`, never `process.env`. Each
 * plugin's own `eslint.config.ts` adds this (its `files` are relative to the plugin); tests and scripts may use it.
 */
export const noProcessEnv = {
	files: ["src/**/*.ts"],
	ignores: ["**/*.test.ts"],
	rules: {
		"no-restricted-properties": [
			"error",
			{
				object: "process",
				property: "env",
				message:
					'Read the environment through "@theholocron/env-utils/lookup" (or resolveValue from "@theholocron/cli"), not process.env.',
			},
		],
	},
} satisfies Linter.Config;

export default [
	...library(),
	...vitest(),
	{
		// ESLint 10 picks the nearest config per file, and a template under `templates/` has its own, so one run (the
		// pre-commit hook passes staged files from both) sees two configs; without a root here the type-aware parser
		// cannot tell which tsconfig directory is this one.
		languageOptions: { parserOptions: { tsconfigRootDir: fileURLToPath(new URL(".", import.meta.url)) } },
	},
	{
		// eslint-plugin-n defaults to Node >=16 when engines.node is absent from
		// a package — override at workspace level to match our engines requirement.
		// TODO: move engines.node into each package.json instead (#111 follow-up).
		settings: { node: { version: ">=22.0.0" } },
	},
	{
		// The package entry also exports `DotenvLoader`, which loads a `.env` from the working directory on import.
		// `/lookup` has the same lookups with no side effects, so nothing here reaches for the entry (#1640).
		files: ["**/*.ts"],
		ignores: ["utils/env-utils/**"],
		rules: {
			"no-restricted-imports": [
				"error",
				{
					paths: [
						{
							name: "@theholocron/env-utils",
							message:
								'Import from "@theholocron/env-utils/lookup": the package entry loads a .env on import.',
						},
					],
				},
			],
		},
	},
	{
		files: ["docs/src/**"],
		rules: {
			// docs/src imports live in root package.json, not docs/package.json
			"n/no-extraneous-import": "off",
		},
	},
	{
		// These utils use browser APIs (navigator, sessionStorage, KeyboardEvent), so the Node.js built-ins
		// rule does not apply to them.
		files: ["utils/location-utils/src/**", "utils/misc-utils/src/**", "utils/storage-utils/src/**"],
		rules: {
			"n/no-unsupported-features/node-builtins": "off",
		},
	},
	{
		// The shareable config packages configure tools their consumers install, so those peers are optional and not
		// installed for the package's own tests, and the `./package.json` export (npm always packs the file) is kept.
		files: ["configs/*/package.json"],
		rules: configPackageJsonRules,
	},
	{
		// CommonJS-only packages: moving them to ESM or an `exports` map would break the tools that `require()` them.
		files: ["configs/browserslist-config/package.json", "configs/tsconfig/package.json"],
		rules: {
			"package-json/prefer-exports": "off",
			"package-json/prefer-type-module": "off",
		},
	},
	{
		// CommonJS entry point of a CommonJS package: browserslist loads it with require().
		files: ["configs/browserslist-config/index.js"],
		languageOptions: { sourceType: "commonjs", globals: { module: "writable", require: "readonly" } },
		rules: { "@typescript-eslint/no-require-imports": "off" },
	},
	{
		files: ["skills/package.json"],
		rules: {
			// the CLI resolves the package root through require.resolve("@theholocron/skills/package.json"),
			// so the export must stay; npm always packs package.json, which no-redundant-files knows and this rule does not
			"package-json/prefer-files-field": "off",
		},
	},
	{
		ignores: [
			"cli/*/dist/**",
			"cli/*/coverage/**",
			"clients/*/dist/**",
			"clients/*/coverage/**",
			"utils/*/dist/**",
			"utils/*/coverage/**",
			"configs/*/dist/**",
			"configs/*/coverage/**",
			"themes/*/dist/**",
			"themes/*/coverage/**",
			"adapters/*/dist/**",
			"adapters/*/coverage/**",
			"components/*/dist/**",
			"components/*/coverage/**",
			"components/*/.next/**",
			"components/*/out/**",
			"components/*/storybook-static/**",
			"icons/*/dist/**",
			"icons/*/coverage/**",
			"icons/*/storybook-static/**",
			// The committed icon sets are written by the generator and are not edited by hand.
			"icons/*/src/generated/**",
			"icons/*/src/fixtures/**",
			// A template is copied into a new repo, which lints it with its own config and installed dependencies; here
			// its files have no tsconfig the type-aware rules can use and no dependencies to resolve.
			"templates/*/**",
			"**/node_modules/**",
		],
	},
] satisfies Linter.Config[];
