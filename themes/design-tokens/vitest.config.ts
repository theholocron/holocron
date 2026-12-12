import { defineConfig } from "vitest/config";

// Plain data and plain tests: no browser is needed.
export default defineConfig({
	test: {
		coverage: {
			exclude: ["**/*.test.*", "**/index.ts", "**/*.type.ts"],
			include: ["src/**/*.ts"],
			provider: "v8",
			reporter: ["text", "lcov"],
			thresholds: { branches: 85, functions: 90, lines: 90, statements: 90 },
		},
		environment: "node",
		include: ["src/**/*.test.ts"],
	},
});
