import { describe, expect, it } from "vitest";

import { compareLayers } from "./compare-layers.js";
import type { LayerSecrets } from "./doctor-secrets.type.js";

const VALUE = "one-shared-value-7c1e";
const secret = (name: string, value: string) => ({ name, value, concealed: true });
const layer = (name: LayerSecrets["layer"], entries: ReturnType<typeof secret>[]): LayerSecrets => ({
	layer: name,
	environment: `acme/demo - ${name}`,
	entries,
});

describe("compareLayers", () => {
	it("names a secret two layers hold with the same value, and the same value under two names", () => {
		const pairs = compareLayers(
			[layer("dev", [secret("A", VALUE), secret("B", "x")]), layer("ci", [secret("A", VALUE), secret("C", "x")])],
			[]
		);
		expect(pairs).toEqual([{ layer: "ci", other: "dev", names: ["A", "C = B"] }]);
	});

	it("leaves out a name that is allowed, in any letter case, between layers that are not the agent's", () => {
		const pairs = compareLayers(
			[layer("dev", [secret("TOKEN", VALUE)]), layer("ci", [secret("token", VALUE)])],
			["Token"]
		);
		expect(pairs).toEqual([{ layer: "ci", other: "dev", names: [] }]);
	});

	it("never lets an allowed name excuse the agent layer holding another layer's value", () => {
		const pairs = compareLayers(
			[
				layer("dev", [secret("TOKEN", VALUE)]),
				layer("ci", [secret("TOKEN", VALUE)]),
				layer("agent", [secret("TOKEN", VALUE)]),
			],
			["TOKEN"]
		);
		expect(pairs).toEqual([
			{ layer: "ci", other: "dev", names: [] },
			{ layer: "agent", other: "dev", names: ["TOKEN"] },
			{ layer: "agent", other: "ci", names: ["TOKEN"] },
		]);
	});

	it("applies the same rule when the agent layer comes first", () => {
		const pairs = compareLayers(
			[layer("agent", [secret("TOKEN", VALUE)]), layer("dev", [secret("TOKEN", VALUE)])],
			["TOKEN"]
		);
		expect(pairs).toEqual([{ layer: "dev", other: "agent", names: ["TOKEN"] }]);
	});

	it("is clean when the agent layer holds a value of its own", () => {
		const pairs = compareLayers(
			[layer("dev", [secret("TOKEN", VALUE)]), layer("agent", [secret("TOKEN", "an-agent-only-value")])],
			["TOKEN"]
		);
		expect(pairs).toEqual([{ layer: "agent", other: "dev", names: [] }]);
	});

	it("ignores a value that is not concealed, and an empty one", () => {
		const pairs = compareLayers(
			[
				layer("dev", [{ name: "DATASET", value: "holocron", concealed: false }, secret("EMPTY", "")]),
				layer("agent", [{ name: "DATASET", value: "holocron", concealed: false }, secret("EMPTY", "")]),
			],
			[]
		);
		expect(pairs).toEqual([{ layer: "agent", other: "dev", names: [] }]);
	});

	it("shows no value in its result", () => {
		const pairs = compareLayers([layer("dev", [secret("A", VALUE)]), layer("agent", [secret("A", VALUE)])], []);
		expect(JSON.stringify(pairs)).not.toContain(VALUE);
	});
});
