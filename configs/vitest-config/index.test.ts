import { describe, expect, it, vi } from "vitest";
import { defineConfig } from "vitest/config";
import type { CoverageV8Options } from "vitest/node";

// storybook() does a dynamic import of this plugin which resolves the .storybook
// directory at call time — mock it so the preset is testable in isolation.
vi.mock("@storybook/addon-vitest/vitest-plugin", () => ({
	storybookTest: vi.fn(() => ({ name: "storybook-vitest-plugin" })),
}));

import { library } from "./bundles/library.js";
import { coverage, node, react, storybook } from "./index.js";

describe("vitest-config — presets", () => {
	it("node() returns config with node environment", () => {
		const config = node();
		expect(config.test?.environment).toBe("node");
		expect(Array.isArray(config.test?.include)).toBe(true);
	});

	it("react() returns config with jsdom environment", () => {
		const config = react();
		expect(config.test?.environment).toBe("jsdom");
	});

	it("react() includes jest-dom setup file", () => {
		const config = react();
		expect(config.test?.setupFiles).toContain("@theholocron/vitest-config/setup/jest-dom");
	});

	it("storybook() returns a config object", async () => {
		const config = await storybook();
		expect(typeof config).toBe("object");
		expect(config.test).toBeDefined();
	});

	it("every preset gives the package its own module cache, so no process clears one another uses", async () => {
		for (const config of [node(), react(), await storybook()]) {
			expect(config.test?.fsModuleCachePath).toBe("node_modules/.vitest-cache");
		}
	});

	it("node() allows a test and a hook long enough to start real processes on a loaded machine", () => {
		const { testTimeout, hookTimeout } = node().test ?? {};
		expect(testTimeout).toBeGreaterThanOrEqual(60_000);
		expect(hookTimeout).toBe(testTimeout);
		expect(library().test?.testTimeout).toBe(testTimeout);
		expect(node({ testTimeout: 1_000 }).test?.testTimeout).toBe(1_000);
	});

	it("presets accept option overrides", () => {
		const config = node({ reporters: ["verbose"] });
		expect(config.test?.reporters).toContain("verbose");
		expect(node({ fsModuleCachePath: "elsewhere" }).test?.fsModuleCachePath).toBe("elsewhere");
	});
});

describe("vitest-config — coverage defaults", () => {
	it("uses v8 provider", () => {
		expect(coverage.provider).toBe("v8");
	});

	it("includes text and lcov reporters", () => {
		expect(coverage.reporter).toContain("text");
		expect(coverage.reporter).toContain("lcov");
	});

	// Vitest 4 removed `coverage.all`; it is a silent no-op there and a type error in Vitest's own options type (#3142).
	it("does not set `all`, which Vitest 4 and 5 removed", () => {
		expect("all" in coverage).toBe(false);
		// @ts-expect-error `all` is not part of the shared coverage object any more; this fails to compile if it returns
		expect(coverage.all).toBeUndefined();
	});

	it("is a valid coverage option object for Vitest, spread with no cast", () => {
		const options: CoverageV8Options = { ...coverage, include: ["src/**/*.ts"] };
		const config = defineConfig({ test: { coverage: { ...coverage, thresholds: { lines: 90 } } } });

		expect(options.provider).toBe("v8");
		expect(config.test?.coverage?.provider).toBe("v8");
		expect(config.test?.coverage?.thresholds?.lines).toBe(90);
	});

	it("expose an array of excludes", () => {
		expect(Array.isArray(coverage.exclude)).toBe(true);
	});

	it("exclude is extensible", () => {
		const extended = [...coverage.exclude, "**/handlers.*"];
		expect(extended).toContain("**/handlers.*");
	});
});

describe("vitest-config — bundles", () => {
	it("library() returns config with coverage thresholds", () => {
		const config = library();
		expect(config.test?.coverage?.thresholds?.lines).toBe(80);
		expect(config.test?.coverage?.thresholds?.branches).toBe(80);
		expect(config.test?.coverage?.thresholds?.functions).toBe(80);
		expect(config.test?.coverage?.thresholds?.statements).toBe(80);
	});

	it("library() leaves the re-export barrel and the shared test helpers out of coverage", () => {
		const exclude = library().test?.coverage?.exclude;
		expect(exclude).toContain("src/index.ts");
		expect(exclude).toContain("src/testing.ts");
	});

	it("library() accepts per-file threshold overrides", () => {
		const config = library({
			thresholds: {
				"src/generated.ts": {
					lines: 0,
					functions: 0,
					branches: 0,
					statements: 0,
				},
			},
		});
		expect(config.test?.coverage?.thresholds?.["src/generated.ts"]).toBeDefined();
	});
});
