import { coverage, node } from "@theholocron/vitest-config";
import { defineConfig } from "vitest/config";

export default defineConfig({
	...node({
		coverage: {
			...coverage,
			include: ["src/**/*.ts"],
			exclude: [
				...coverage.exclude,
				// CLI entry — yargs wiring, not unit-testable
				"src/cli.ts",
				// Test helpers and the fake adapter
				"src/__tests__/**",
			],
		},
	}),
});
