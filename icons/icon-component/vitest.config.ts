import { coverage, storybook } from "@theholocron/vitest-config";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig, defineProject } from "vitest/config";

// Three projects share one coverage report:
//  - `storybook`: every story is a test, and its `play` function is the assertion (`@storybook/addon-vitest`).
//  - `unit`: the `src/**/*.test.*` files, in a browser, for the components' behaviour the stories do not assert.
//  - `generator`: the `scripts/**/*.test.ts` files, in Node, for the build step that reads the licensed fonts. They run
//    against a synthetic font drawn for the tests (`scripts/fixtures`), never the Symbolset files.
export default defineConfig(async () => ({
	test: {
		coverage: {
			...coverage,
			// The command-line entry, the benchmark and the generated sets are not the code under test.
			exclude: [
				...coverage.exclude,
				"**/*.story.*",
				"**/*.test.*",
				"**/index.ts",
				"scripts/bench/**",
				"scripts/cli.ts",
				"src/fixtures/**",
				"src/generated/**",
			],
			include: ["src/**/*.{ts,tsx}", "scripts/**/*.ts"],
			thresholds: { branches: 85, functions: 90, lines: 90, statements: 90 },
		},
		projects: [
			// The shared preset types its plugin list as a promise, which `projects` does not accept; it is a plugin list at run time.
			// The gallery story renders every committed icon (about 4,000), which takes longer than the default 15 seconds
			// on a CI runner.
			// `dedupe`: the preset loads Storybook's Vitest plugin from the shared config's own dependencies, which in this
			// workspace may resolve a second copy of React; one copy has to render the stories and the icons.
			{
				...((await storybook(".storybook", {
					globals: true,
					setupFiles: ["./vitest.setup.ts"],
					testTimeout: 60_000,
				})) as object),
				resolve: { dedupe: ["react", "react-dom"] },
			} as never,
			defineProject({
				test: {
					browser: {
						enabled: true,
						headless: true,
						instances: [{ browser: "chromium" }],
						provider: playwright({}),
					},
					include: ["src/**/*.test.{ts,tsx}"],
					name: "unit",
					setupFiles: ["./vitest.unit.setup.ts"],
				},
			}),
			defineProject({
				test: { environment: "node", include: ["scripts/**/*.test.ts"], name: "generator" },
			}),
		],
	},
}));
