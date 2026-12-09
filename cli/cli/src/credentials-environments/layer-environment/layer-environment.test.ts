import { describe, expect, it } from "vitest";

import { ENVIRONMENT_LAYERS, isEnvironmentLayer, layerEnvironment } from "./layer-environment.js";

describe("layerEnvironment", () => {
	const LAYERS_OF_A_REPOSITORY = ENVIRONMENT_LAYERS.filter((layer) => layer !== "agent");

	it.each(LAYERS_OF_A_REPOSITORY)("names the %s layer after the repository", (layer) => {
		expect(layerEnvironment("theholocron/components", layer)).toBe(`theholocron/components - ${layer}`);
	});

	describe("the agent layer (holocron#3163)", () => {
		it("is the CLI's own Environment in every repository of the organization", () => {
			expect(layerEnvironment("theholocron/holocron", "agent")).toBe("theholocron/holocron - agent");
			expect(layerEnvironment("theholocron/components", "agent")).toBe("theholocron/holocron - agent");
			expect(layerEnvironment("theholocron/.github", "agent")).toBe("theholocron/holocron - agent");
		});

		it("takes the organization from the repository, so another organization has its own", () => {
			expect(layerEnvironment("acme/app", "agent")).toBe("acme/holocron - agent");
		});

		it("keeps the repository's own name when the slug has no organization to take", () => {
			expect(layerEnvironment("standalone", "agent")).toBe("standalone - agent");
			expect(layerEnvironment("/odd", "agent")).toBe("/odd - agent");
		});

		it("leaves every other layer of the same repository on its own repository", () => {
			for (const layer of LAYERS_OF_A_REPOSITORY) {
				expect(layerEnvironment("theholocron/components", layer)).not.toContain("holocron - ");
			}
		});
	});
});

describe("isEnvironmentLayer", () => {
	it.each(["local", "dev", "ci", "prod", "preview", "agent"])("accepts %s", (word) => {
		expect(isEnvironmentLayer(word)).toBe(true);
	});

	it.each(["Prod", "production", "Holocron - GitHub Actions", "", 3, undefined])("rejects %j", (word) => {
		expect(isEnvironmentLayer(word)).toBe(false);
	});
});
