import { describe, expect, it } from "vitest";

import { environmentLayers } from "./environment-layers.js";

describe("environmentLayers", () => {
	const slug = "theholocron/holocron";

	it("reads local, optional, and then dev on a machine", () => {
		expect(environmentLayers(slug, "local")).toEqual([
			{ name: `${slug} - local`, optional: true },
			{ name: `${slug} - dev`, optional: false },
		]);
	});

	it.each([
		["development", "dev"],
		["ci", "ci"],
		["production", "prod"],
		["agent", "agent"],
	] as const)("reads only its own Environment in the %s layer", (layer, suffix) => {
		expect(environmentLayers(slug, layer)).toEqual([{ name: `${slug} - ${suffix}`, optional: false }]);
	});

	it("makes an agent's Environment required, and never falls back to a person's local or dev", () => {
		const names = environmentLayers(slug, "agent").map((candidate) => candidate.name);
		expect(names).toEqual([`${slug} - agent`]);
		expect(names).not.toContain(`${slug} - local`);
		expect(names).not.toContain(`${slug} - dev`);
	});

	it.each(["test", "preview"] as const)("reads none in the %s layer", (layer) => {
		expect(environmentLayers(slug, layer)).toEqual([]);
	});
});
