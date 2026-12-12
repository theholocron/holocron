import { coverage, storybook } from "@theholocron/vitest-config";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig, defineProject } from "vitest/config";

// Two projects share one coverage report:
//  - `storybook`: every story is a test, and its `play` function is the assertion (`@storybook/addon-vitest`).
//  - `unit`: the `src/**/*.test.*` files, in a browser, with the sound library mocked, so no test plays or fetches audio.
export default defineConfig(async () => ({
	test: {
		coverage: {
			...coverage,
			// Index files and stories are not the code under test.
			exclude: [...coverage.exclude, "**/*.story.*", "**/*.test.*", "**/index.ts"],
			include: ["src/**/*.{ts,tsx}"],
			thresholds: { branches: 85, functions: 90, lines: 90, statements: 90 },
		},
		projects: [
			// The shared preset types its plugin list as a promise, which `projects` does not accept; it is a plugin list at run time.
			// `dedupe`: the preset loads Storybook's Vitest plugin from the shared config's own dependencies, which in this
			// workspace may resolve a second copy of React; one copy has to render the stories.
			{
				...((await storybook(".storybook", {
					globals: true,
					setupFiles: ["./vitest.setup.ts"],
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
		],
	},
}));
