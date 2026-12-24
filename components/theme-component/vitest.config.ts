import { tamaguiDefine } from "@theholocron/holocron-adapter-tamagui/vite";
import { coverage, storybook } from "@theholocron/vitest-config";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig, defineProject } from "vitest/config";

// Two projects share one browser and one coverage report:
//  - `storybook`: every story is a test, and its `play` function is the assertion (`@storybook/addon-vitest`).
//  - `unit`: the `*.test.ts` and `*.test.tsx` files, for behaviour the stories do not assert.
export default defineConfig(async () => ({
	test: {
		coverage: {
			...coverage,
			// Count only the components: the stories are not the code under test.
			include: ["src/**/*.{ts,tsx}"],
			exclude: [
				...coverage.exclude,
				"**/*.story.*",
				"**/*.test.*",
				"**/index.ts",
				"**/testing/**",
				"src/prefs.ts",
			],
			thresholds: { branches: 85, functions: 90, lines: 90, statements: 90 },
		},
		projects: [
			// The shared preset types its plugin list as a promise, which `projects` does not accept; it is a plugin list at run time.
			(await storybook(".storybook", {})) as never,
			defineProject({
				define: tamaguiDefine,
				test: {
					name: "unit",
					include: ["src/**/*.test.{ts,tsx}"],
					setupFiles: ["./vitest.unit.setup.ts"],
					browser: {
						enabled: true,
						headless: true,
						provider: playwright({}),
						instances: [{ browser: "chromium" }],
					},
				},
			}),
		],
	},
}));
