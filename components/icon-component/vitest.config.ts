import * as path from "node:path";

import { tamaguiDefine } from "@theholocron/holocron-adapter-tamagui/vite";
import { coverage, storybook } from "@theholocron/vitest-config";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig, defineProject } from "vitest/config";

// Two projects share one coverage report:
//  - `storybook`: every story is a test, and its `play` function is the assertion (`@storybook/addon-vitest`).
//  - `unit`: the `src/**/*.test.*` files, in a browser, for the components' behaviour the stories do not assert.
export default defineConfig(async () => ({
	test: {
		coverage: {
			...coverage,
			// Index files and stories are not the code under test.
			exclude: [...coverage.exclude, "**/*.story.*", "**/*.test.*", "**/*.mock.*", "**/index.ts"],
			include: ["src/**/*.{ts,tsx}"],
			thresholds: { branches: 85, functions: 90, lines: 90, statements: 90 },
		},
		projects: [
			// The shared preset types its plugin list as a promise, which `projects` does not accept; it is a plugin list at run time.
			// The gallery story renders every icon of two sets, which takes longer than the default 15 seconds on a CI runner.
			// `dedupe`: the preset loads Storybook's Vitest plugin from the shared config's own dependencies, which in this
			// workspace may resolve a second copy of React; one copy has to render the stories and the icons.
			{
				...((await storybook(".storybook", {
					globals: true,
					testTimeout: 60_000,
				})) as object),
				resolve: { dedupe: ["react", "react-dom"] },
			} as never,
			defineProject({
				// Tamagui reads `process.env`, which a browser does not have.
				define: tamaguiDefine,
				// The React Native entry draws with `react-native-svg`, which a browser cannot load; the tests read a stand-in.
				resolve: {
					alias: { "react-native-svg": path.resolve(__dirname, "src/native/react-native-svg.mock.tsx") },
				},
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
		],
	},
}));
