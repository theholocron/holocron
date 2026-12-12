import { afterEach, describe, expect, it, vi } from "vitest";

import { resolveEnvironment } from "./environment.utils";

describe("resolveEnvironment", () => {
	afterEach(() => vi.unstubAllEnvs());

	it("takes the first valid variable", () => {
		vi.stubEnv("NEXT_PUBLIC_ENVIRONMENT", "nonsense");
		vi.stubEnv("NODE_ENV", "staging");

		expect(resolveEnvironment()).toBe("staging");
	});

	it("falls back to production", () => {
		vi.stubEnv("NEXT_PUBLIC_ENVIRONMENT", "");
		vi.stubEnv("NODE_ENV", "");
		vi.stubEnv("ENVIRONMENT", "");

		expect(resolveEnvironment()).toBe("production");
	});
});
