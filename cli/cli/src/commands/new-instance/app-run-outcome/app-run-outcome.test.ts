import { describe, expect, it } from "vitest";

import { appRunOutcome } from "./app-run-outcome.js";

describe("appRunOutcome", () => {
	it("fails only for a failing report, keeping its message", () => {
		expect(appRunOutcome({ status: "fail", message: "403" })).toEqual({ status: "fail", message: "403" });
	});

	it("is ok for a report that did its work", () => {
		expect(appRunOutcome({ status: "ok", message: "synced 4" })).toEqual({ status: "ok", message: "synced 4" });
	});

	it("is ok, and says so, for an app with nothing to do", () => {
		expect(appRunOutcome({ status: "nothing", message: "no destination" })).toEqual({
			status: "ok",
			message: "skipped, nothing to do: no destination",
		});
	});

	it("is ok, and says so, for a dry run", () => {
		expect(appRunOutcome({ status: "dry-run", message: "would deploy" })).toEqual({
			status: "ok",
			message: "dry run, nothing written: would deploy",
		});
	});
});
