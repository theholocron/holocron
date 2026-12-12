import { tamaguiDefine } from "@theholocron/holocron-adapter-tamagui/vite";
import { coverage, storybook } from "@theholocron/vitest-config";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

// The stories are the component tests (`@storybook/addon-vitest`); `src/**/*.test.*` holds the unit tests of the logic
// the stories do not assert. Both run in a real browser.
const storybookProject = await storybook(".storybook", { globals: true, setupFiles: ["./vitest.setup.ts"] });

export default defineConfig({
	test: {
		coverage: {
			...coverage,
			exclude: [...coverage.exclude, "**/*.story.*", "**/*.test.*", "**/index.ts", "app/**", ".storybook/**"],
			include: ["src/**/*.{ts,tsx}"],
			thresholds: { branches: 85, functions: 90, lines: 90, statements: 90 },
		},
		// The shared preset types its plugin list as a promise, which `projects` does not accept; it is a plugin list at run time.
		projects: [
			storybookProject as never,
			{
				define: tamaguiDefine,
				test: {
					browser: {
						enabled: true,
						headless: true,
						instances: [{ browser: "chromium" }],
						provider: playwright({}),
					},
					include: ["src/**/*.test.{ts,tsx}"],
					name: "unit",
				},
			},
		],
	},
});
