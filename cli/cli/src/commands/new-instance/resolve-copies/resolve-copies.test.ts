import { describe, expect, it } from "vitest";

import type { InstanceInput } from "../../instance-inputs/instance-inputs.type.js";
import type { EnvironmentRead } from "../run-new-instance/run-new-instance.type.js";
import { resolveCopies } from "./resolve-copies.js";

const COPY: InstanceInput = { name: "A", source: "copy" };
const none = () => false;

describe("resolveCopies", () => {
	it("leaves every input that is not a copy alone", () => {
		const inputs: InstanceInput[] = [
			{ name: "G", source: "generate" },
			{ name: "P", source: "person" },
		];
		expect(resolveCopies(inputs, undefined, none, "prod")).toEqual({ inputs, values: new Map(), demoted: [] });
	});

	it("leaves a copy the instance already holds as it is, without reading prod", () => {
		const result = resolveCopies([COPY], undefined, (name) => name === "A", "prod");
		expect(result.inputs).toEqual([COPY]);
		expect(result.values.size).toBe(0);
		expect(result.demoted).toEqual([]);
	});

	it("takes a value from prod when it is there, not blank and not concealed", () => {
		const read: EnvironmentRead = { status: "ok", entries: { A: { blank: false, concealed: false, value: "v" } } };
		const result = resolveCopies([COPY], read, none, "prod");
		expect(result.inputs).toEqual([COPY]);
		expect(result.values.get("A")).toBe("v");
	});

	it.each([
		["prod could not be read", undefined, "prod could not be read"],
		[
			"prod could not be read with a reason",
			{ status: "unreadable", reason: "no token" } as EnvironmentRead,
			"prod could not be read: no token",
		],
		["prod does not exist", { status: "missing" } as EnvironmentRead, "prod does not exist"],
		["prod holds no such name", { status: "ok", entries: {} } as EnvironmentRead, "prod holds no A"],
		[
			"the value is concealed",
			{ status: "ok", entries: { A: { blank: false, concealed: true, value: "v" } } } as EnvironmentRead,
			"A is concealed in prod, and a concealed value is never copied",
		],
		[
			"the value is blank",
			{ status: "ok", entries: { A: { blank: true, concealed: false } } } as EnvironmentRead,
			"A is blank in prod",
		],
		[
			"the value was not returned",
			{ status: "ok", entries: { A: { blank: false, concealed: false } } } as EnvironmentRead,
			"A is blank in prod",
		],
	])("turns the copy into a person's input when %s", (_label, read, why) => {
		const result = resolveCopies([COPY], read, none, "prod");
		expect(result.inputs).toEqual([{ name: "A", source: "person" }]);
		expect(result.values.size).toBe(0);
		expect(result.demoted).toEqual([{ name: "A", why }]);
	});
});
