import { describe, expect, it, vi } from "vitest";

import { offerRealRun } from "./offer-real-run.js";
import type { OfferRealRunInput } from "./offer-real-run.type.js";
import { withoutDryRun } from "./without-dry-run.js";

function input(over: Partial<OfferRealRunInput> = {}): OfferRealRunInput {
	return {
		words: ["sync", "secrets"],
		args: ["sync", "secrets", "--env", "ci", "--dry-run"],
		dryRun: true,
		exitCode: 0,
		interactive: true,
		ci: false,
		preview: false,
		supportsDryRun: () => true,
		confirm: vi.fn(async () => true),
		spawn: vi.fn(async () => 0),
		...over,
	};
}

describe("offerRealRun", () => {
	it("asks after a clean dry run and runs the same command without --dry-run", async () => {
		const i = input();
		expect(await offerRealRun(i)).toBe(0);
		expect(i.confirm).toHaveBeenCalledWith("Dry run complete — run it for real?");
		expect(i.spawn).toHaveBeenCalledWith(["sync", "secrets", "--env", "ci"]);
	});

	it("returns the real run's exit code", async () => {
		expect(await offerRealRun(input({ spawn: vi.fn(async () => 3) }))).toBe(3);
	});

	it("does nothing on a no", async () => {
		const i = input({ confirm: vi.fn(async () => false) });
		expect(await offerRealRun(i)).toBeUndefined();
		expect(i.spawn).not.toHaveBeenCalled();
	});

	it.each([
		["a run that is not a dry run", { dryRun: false }],
		["a failed dry run", { exitCode: 1 }],
		["no terminal", { interactive: false }],
		["CI", { ci: true }],
		["the menu's own preview", { preview: true }],
		["a command with no dry run", { supportsDryRun: () => false }],
		["help", { args: ["sync", "--dry-run", "--help"] }],
		["the version", { args: ["--version", "--dry-run"] }],
	])("asks nothing for %s", async (_name, over) => {
		const i = input(over as Partial<OfferRealRunInput>);
		expect(await offerRealRun(i)).toBeUndefined();
		expect(i.confirm).not.toHaveBeenCalled();
		expect(i.spawn).not.toHaveBeenCalled();
	});
});

describe("withoutDryRun", () => {
	it("removes the flag in both spellings and keeps the rest", () => {
		expect(withoutDryRun(["a", "--dry-run", "--x", "--dry-run=true", "b"])).toEqual(["a", "--x", "b"]);
	});

	it("leaves what follows a bare -- alone", () => {
		expect(withoutDryRun(["run", "test", "--dry-run", "--", "--dry-run", "x"])).toEqual([
			"run",
			"test",
			"--",
			"--dry-run",
			"x",
		]);
	});
});
