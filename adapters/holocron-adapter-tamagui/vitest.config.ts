import { defineConfig } from "vitest/config";

// Only the part that is plain data in, plain data out is tested here; the components' stories exercise the rest.
export default defineConfig({
	test: {
		coverage: {
			exclude: ["**/*.test.*", "**/index.ts", "**/tamagui.config.ts", "**/provider.tsx", "**/vite.ts"],
			include: ["src/**/*.{ts,tsx}"],
			provider: "v8",
			reporter: ["text", "lcov"],
			thresholds: { branches: 85, functions: 90, lines: 90, statements: 90 },
		},
		environment: "node",
		include: ["src/**/*.test.ts"],
	},
});
