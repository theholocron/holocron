import { describe, expect, it } from "vitest";

import { commandSupportsDryRun } from "./command-supports-dry-run.js";

const entries = [
	{ name: "sync secrets", supportsDryRun: true },
	{ name: "doctor", supportsDryRun: false },
	{ name: "new" },
];

describe("commandSupportsDryRun", () => {
	it("reads the command from its leading words, ignoring the rest", () => {
		expect(commandSupportsDryRun(["sync", "secrets", "extra"], entries)).toBe(true);
	});

	it("is false for a command that does not declare it, or is not registered", () => {
		expect(commandSupportsDryRun(["doctor", "secrets"], entries)).toBe(false);
		expect(commandSupportsDryRun(["new"], entries)).toBe(false);
		expect(commandSupportsDryRun(["nothing"], entries)).toBe(false);
		expect(commandSupportsDryRun([], entries)).toBe(false);
	});
});
