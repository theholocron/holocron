import { describe, expect, it } from "vitest";

import { stepRow } from "./step-row.js";

describe("stepRow", () => {
	it.each([
		["ok", "ok"],
		["fail", "fail"],
		["skip", "skip"],
		["dry-run", "skip"],
	] as const)("turns a %s setup step into a %s row", (from, to) => {
		expect(stepRow({ capability: "deployment", step: "ensureProject p", status: from }).status).toBe(to);
	});

	it("keeps the step's message, and says a dry-run step would run", () => {
		expect(stepRow({ capability: "dns", step: "upsertRecord a", status: "ok", message: "made" })).toEqual({
			id: "instance:dns:upsertRecord a",
			title: "upsertRecord a",
			status: "ok",
			detail: "made",
			problems: [],
		});
		expect(stepRow({ capability: "dns", step: "upsertRecord a", status: "dry-run" }).detail).toBe("would run");
		expect(stepRow({ capability: "dns", step: "upsertRecord a", status: "ok" }).detail).toBe("");
	});
});
