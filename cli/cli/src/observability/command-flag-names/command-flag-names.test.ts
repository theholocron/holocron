import { describe, expect, it } from "vitest";

import { commandFlagNames } from "./command-flag-names.js";

describe("commandFlagNames", () => {
	it("gives the names only, once each, in order", () => {
		expect(commandFlagNames(["sync", "specs", "--dry-run", "--env=prod", "-y", "--dry-run"])).toEqual([
			"dry-run",
			"env",
			"y",
		]);
	});

	it("never records a value or a positional", () => {
		const canary = "ghp_CANARYsecret123";
		const names = commandFlagNames([
			"new",
			"secret",
			canary,
			"--token",
			canary,
			`--title=${canary}`,
			"-x",
			"-secret",
		]);
		expect(names).toEqual(["token", "title", "x"]);
		expect(JSON.stringify(names)).not.toContain("CANARY");
	});

	it("stops at a bare double dash and ignores help and version", () => {
		expect(commandFlagNames(["run", "test", "--help", "-v", "--version", "-h", "--", "--after"])).toEqual([]);
		expect(commandFlagNames(["run", "--quiet", "--", "--after"])).toEqual(["quiet"]);
	});

	it("leaves out a name with other characters", () => {
		expect(commandFlagNames(["--", "--$(whoami)"])).toEqual([]);
		expect(commandFlagNames(["--$(whoami)", "--", "---x", "--1a"])).toEqual([]);
	});
});
