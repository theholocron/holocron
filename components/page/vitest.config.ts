import { tamaguiDefine } from "@theholocron/holocron-adapter-tamagui/vite";
import { coverage, storybook } from "@theholocron/vitest-config";
import react from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

/**
 * Two projects, both in a real browser:
 * - `storybook`: every story is a test, its `play` function the assertions (`@storybook/addon-vitest`);
 * - `unit`: `*.test.tsx` component tests for what the stories do not assert.
 */
export default defineConfig(async () => ({
	test: {
		coverage: {
			// Not `...coverage`: the shared preset sets `all`, an option Vitest 5 no longer has, which breaks the types.
			provider: coverage.provider,
			reporter: coverage.reporter,
			exclude: [...coverage.exclude, "**/*.story.*", "**/*.test.*", "**/*.cy.*", "**/mocks/**", "**/*.d.ts"],
			include: ["src/**/*.{ts,tsx}"],
			thresholds: { branches: 85, functions: 90, lines: 90, statements: 90 },
		},
		// The shared preset types its plugin list as a promise, which `projects` does not accept; it is a plugin list at run time.
		projects: [
			(await storybook(".storybook", { globals: true, setupFiles: ["./vitest.setup.ts"] })) as never,
			// `as never`: this project object is a plugin list at run time but does not satisfy the declared project type.
			{
				define: tamaguiDefine,
				plugins: [react()],
				test: {
					name: "unit",
					browser: {
						enabled: true,
						headless: true,
						instances: [{ browser: "chromium" }],
						provider: playwright({}),
					},
					include: ["src/**/*.test.{ts,tsx}"],
				},
			} as never,
		],
	},
}));
