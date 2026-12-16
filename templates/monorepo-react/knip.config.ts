import type { KnipConfig } from "knip";

const config: KnipConfig = {
	workspaces: {
		".": {
			// commitlint.config.ts, eslint.config.ts, prettier.config.ts auto-detected by Knip plugins
			entry: ["holocron.config.ts"],
			project: ["*.ts", "*.cjs"],
			// standalone tool configs — not imported by project code
			// (devmoji.config.cjs is written by holocron sync and read by the commit hook)
			ignoreFiles: ["devmoji.config.cjs", "lighthouse.config.cjs"],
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
			project: ["src/**/*.{ts,tsx,mdx}", "*.ts"],
			ignoreDependencies: [
				// the package's prettier config is named by its `prettier` key, which Knip does not follow
				"@theholocron/prettier-config",
				// run by CI (`chromatic` binary), not imported
				"chromatic",
			],
		},
	},
	ignoreDependencies: [
		// tool configs are not files here: the CLI falls back to the shared package (holocron run), which must stay installed
		"@commitlint/cli",
		// passed as --config arg to lint-staged binary in .husky/pre-commit
		"@theholocron/lint-staged-config",
		// run by the pre-commit hook `holocron sync` generates, so no file in the repo imports it
		"lint-staged",
		// loaded at runtime by the holocron plugin system — not a static import
		"@theholocron/holocron-plugin-cloudflare",
		"@theholocron/holocron-plugin-codecov",
		"@theholocron/holocron-plugin-fern",
		"@theholocron/holocron-plugin-github",
		"@theholocron/holocron-plugin-1password",
		// skills referenced as strings in holocron.config.ts
		"@theholocron/skills",
		// config packages loaded via config file resolution — not static imports
		"@theholocron/commitlint-config",
		"@theholocron/lighthouse-config",
		// binary tools — invoked via CLI or hooks, not module imports
		"sort-package-json",
	],
	// tools `holocron run` calls from the system path (Brewfile), not from node_modules
	ignoreBinaries: ["editorconfig-checker", "markdownlint-cli2", "yamllint", "betterleaks"],
	ignoreExportsUsedInFile: true,
};

export default config;
