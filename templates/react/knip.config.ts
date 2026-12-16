import type { KnipConfig } from "knip";

const config: KnipConfig = {
	workspaces: {
		".": {
			// src/index.ts, vitest.config.ts auto-detected by Knip plugins
			entry: [
				"holocron.config.ts",
				// MSW handler files — public API for consumers; not imported by app code
				"src/**/handlers.ts",
			],
			project: ["src/**/*.{ts,tsx,mdx}", "*.config.ts", "*.config.cjs"],
			// standalone tool configs — not imported by project code
			// (devmoji.config.cjs is written by holocron sync and read by the commit hook)
			ignoreFiles: ["devmoji.config.cjs", "lighthouse.config.cjs"],
			// astro.config.ts is the docs build config, not an Astro workspace — disable plugin
			astro: false,
		},
		docs: {
			// astro.config.ts lives at the repo root, not here — set entry explicitly
			entry: ["src/content.config.ts"],
		},
	},
	ignoreDependencies: [
		// tool configs are not files here: the CLI falls back to the shared package (holocron run), which must stay installed
		"@commitlint/cli",
		// commitlint "extends" uses string shorthand
		"@theholocron/commitlint-config",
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
		"@theholocron/lighthouse-config",
		"@theholocron/storybook-config",
		// pinned as a pnpm override; not directly imported by root code
		"@commitlint/config-conventional",
		// storybook addon referenced as a string in main.ts addons array
		"storybook-addon-pseudo-states",
		// binary tools — invoked via CLI or hooks, not module imports
		"alex",
		"sort-package-json",
		"tsc-files",
	],
	// tools `holocron run` calls from the system path (Brewfile), not from node_modules
	ignoreBinaries: ["editorconfig-checker", "markdownlint-cli2", "yamllint", "betterleaks"],
	ignoreExportsUsedInFile: true,
};

export default config;
