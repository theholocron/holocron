import { coverage } from "@theholocron/vitest-config";
import { defineConfig } from "vitest/config";

// The tests are the generator's, in Node: they run against a synthetic font drawn for the tests (`scripts/fixtures`),
// never the Symbolset files.
export default defineConfig({
	test: {
		coverage: {
			...coverage,
			// The command-line entry and the generated sets are not the code under test.
			exclude: [
				...coverage.exclude,
				"**/*.test.*",
				"**/index.ts",
				"scripts/cli.ts",
				"src/fixtures/**",
				"src/generated/**",
			],
			include: ["src/**/*.ts", "scripts/**/*.ts"],
			thresholds: { branches: 85, functions: 90, lines: 90, statements: 90 },
		},
		environment: "node",
		include: ["scripts/**/*.test.ts"],
	},
});
