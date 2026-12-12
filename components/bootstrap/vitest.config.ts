import { coverage, storybook } from "@theholocron/vitest-config";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Two projects share one coverage report:
// - `storybook`: the stories, run in a browser (`@storybook/addon-vitest`);
// - `unit`: `*.test.{ts,tsx}` files, run in jsdom with Testing Library, for logic a story does not assert.
export default defineConfig(async () => ({
	test: {
		coverage: {
			...coverage,
			exclude: [
				...coverage.exclude,
				"**/*.story.*",
				"**/*.mock.*",
				"**/*.test.*",
				"**/*.cy.*",
				"**/handlers.*",
				"**/index.ts", // barrels
				".storybook/**",
				"app/**", // Next route files and the msw worker start-up
				"vitest.*.ts",
			],
			include: ["src/**/*.{ts,tsx}", "page/**/*.{ts,tsx}"],
			thresholds: { branches: 85, functions: 90, lines: 90, statements: 90 },
		},
		// The shared preset types its plugin list as a promise, which `projects` does not accept; it is a plugin list at run time.
		projects: [
			(await storybook(".storybook", { globals: true, setupFiles: ["./vitest.setup.ts"] })) as never,
			{
				plugins: [react()],
				test: {
					environment: "jsdom",
					globals: true,
					include: ["**/*.test.{ts,tsx}"],
					name: "unit",
					setupFiles: ["./vitest.unit.setup.ts"],
				},
			},
		],
	},
}));
