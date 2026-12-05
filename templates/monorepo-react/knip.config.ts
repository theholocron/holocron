import type { KnipConfig } from "knip";

const config: KnipConfig = {
	workspaces: {
		".": {
			// commitlint.config.ts, eslint.config.ts, prettier.config.ts auto-detected by Knip plugins
			entry: ["holocron.config.ts"],
			project: ["*.ts", "*.cjs"],
			// standalone tool configs — not imported by project code
			ignoreFiles: ["lighthouse.config.cjs"],
			// astro.config.ts is the docs build config, not an Astro workspace — disable plugin
			astro: false,
		},
		docs: {
			// astro.config.ts lives at repo root, not here — set entry explicitly
			entry: ["src/content.config.ts"],
			project: ["src/**/*.ts"],
		},
		"packages/*": {
			// src/index.ts, vite.config.ts, vitest.config.ts, eslint.config.ts auto-detected by Knip plugins
			project: ["src/**/*.{ts,tsx}", "*.ts"],
			ignoreDependencies: [
				// tool configs are not files here: the CLI falls back to the shared package (holocron run), which must stay installed
				"@theholocron/prettier-config",
				"@theholocron/commitlint-config",
				"@commitlint/cli",
				"prettier",
				// run by CI (`chromatic` binary) and by the Vitest browser provider, not imported
				"chromatic",
				"@vitest/browser",
				"@vitest/browser-playwright",
				"@vitest/coverage-v8",
				"jsdom",
				"playwright",
			],
		},
	},
	ignoreDependencies: [
		// registered as an Astro integration by @theholocron/astro-config — not a direct import
		"@astrojs/react",
		// passed as --config arg to lint-staged binary in .husky/pre-commit
		"@theholocron/lint-staged-config",
		// loaded at runtime by the holocron plugin system — not a static import
		"@theholocron/holocron-plugin-cloudflare",
		"@theholocron/holocron-plugin-codecov",
		"@theholocron/holocron-plugin-fern",
		"@theholocron/holocron-plugin-github",
		// skills referenced as strings in holocron.config.ts
		"@theholocron/skills",
		// config packages loaded via config file resolution — not static imports
		"@theholocron/commitlint-config",
		"@theholocron/eslint-config",
		"@theholocron/lighthouse-config",
		"@theholocron/prettier-config",
		// binary tools — invoked via CLI or hooks, not module imports
		"prettier",
		"sort-package-json",
	],
	ignoreExportsUsedInFile: true,
};

export default config;
