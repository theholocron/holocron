import { describe, expect, it } from "vitest";

import { labelOf, layerOf, providerGroup } from "./matrix-names.js";

describe("layerOf and labelOf", () => {
	it.each(["local", "dev", "ci", "prod", "preview"] as const)(
		"reads the %s layer of an Environment name",
		(layer) => {
			expect(layerOf(`acme/demo - ${layer}`, "ci")).toBe(layer);
			expect(labelOf(`acme/demo - ${layer}`)).toBe(layer);
		}
	);

	it("gives a literal name the fallback layer and its own name as the label", () => {
		expect(layerOf("Shared secrets", "prod")).toBe("prod");
		expect(labelOf("Shared secrets")).toBe("Shared secrets");
	});
});

describe("providerGroup", () => {
	it("names the 1Password group, another provider's group and the bare one", () => {
		expect(providerGroup("1password")).toBe("1Password");
		expect(providerGroup("doppler")).toBe("Vault doppler");
		expect(providerGroup(undefined)).toBe("Vault");
	});
});
