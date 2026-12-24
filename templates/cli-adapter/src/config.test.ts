import { describe, expect, it } from "vitest";

import { HttpRegistryProvider } from "./adapters/http-registry";
import { createAdapters } from "./config";
import { MissingConfigError } from "./domain/errors";

describe("createAdapters", () => {
	it("throws MissingConfigError naming the variable when the token is unset or empty", () => {
		for (const env of [{}, { EXAMPLE_API_TOKEN: "" }]) {
			expect(() => createAdapters(env).registry()).toThrow(MissingConfigError);
		}
		expect(() => createAdapters({}).registry()).toThrow(/EXAMPLE_API_TOKEN/);
	});

	it("builds the HTTP adapter lazily from the environment", () => {
		const adapters = createAdapters({ EXAMPLE_API_TOKEN: "t", EXAMPLE_API_URL: "https://x.test" });
		expect(adapters.registry()).toBeInstanceOf(HttpRegistryProvider);
		expect(createAdapters({ EXAMPLE_API_TOKEN: "t" }).registry()).toBeInstanceOf(HttpRegistryProvider);
	});
});
