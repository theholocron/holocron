import { coverageConfigDefaults } from "vitest/config";

/**
 * Default Vitest coverage options: the V8 provider with text and lcov reports.
 *
 * There is no `all` option: Vitest 4 removed it, so coverage counts the files the tests load, and `coverage.include`
 * adds the ones they do not (holocron#3142). A package that wants unloaded source counted sets `include` in its own
 * config.
 */
export const coverage = {
	/** Paths excluded from coverage, starting from Vitest's own defaults. */
	exclude: [...coverageConfigDefaults.exclude] as string[],
	/** The coverage provider: V8's built-in coverage. */
	provider: "v8" as const,
	/** The report formats: a terminal `text` table and an `lcov` file. */
	reporter: ["text", "lcov"] as string[],
};
