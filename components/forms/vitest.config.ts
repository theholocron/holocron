import { tamaguiDefine } from "@theholocron/holocron-adapter-tamagui/vite";
import { coverage, storybook } from "@theholocron/vitest-config";
import { defineConfig } from "vitest/config";

// Two projects: the Storybook stories, run in a browser (`@storybook/addon-vitest`), and component tests in jsdom.
export default defineConfig(async () => ({
	test: {
		coverage: {
			...coverage,
			// Only the component sources are measured: not the stories that exercise them, the fixtures, the
			// development app or the tool configs.
			all: true,
			exclude: [
				...coverage.exclude,
				"**/*.story.*",
				"**/*.mock.*",
				"**/*.cy.*",
				"**/*.data.*",
				"**/index.ts",
				"app/**",
				".storybook/**",
			],
			include: ["src/**/*.{ts,tsx}"],
			thresholds: { branches: 85, functions: 90, lines: 90, statements: 90 },
		},
		// The shared preset types its plugin list as a promise, which `projects` does not accept; it is a plugin list at run time.
		projects: [
			(await storybook(".storybook", { globals: true, setupFiles: ["./vitest.setup.ts"] })) as never,
			// Component tests that the stories do not cover, in jsdom (fast, and no browser needed).
			{
				define: tamaguiDefine,
				test: {
					environment: "jsdom",
					include: ["src/**/*.test.{ts,tsx}"],
					name: "unit",
					setupFiles: ["./vitest.unit.setup.ts"],
				},
			},
		],
	},
}));
