import { describe, expect, it } from "vitest";

import { commandPath } from "./command-path.js";

describe("commandPath", () => {
	it("joins the command's own words", () => {
		expect(commandPath(["sync", "specs"])).toBe("sync specs");
		expect(commandPath(["probe", "docs", "coverage"])).toBe("probe docs coverage");
	});

	it("keeps at most three words", () => {
		expect(commandPath(["probe", "docs", "coverage", "extra"])).toBe("probe docs coverage");
	});

	it("stops at a word that is not spelled like a command", () => {
		expect(commandPath(["start", "work", "123"])).toBe("start work");
		expect(commandPath(["new", "secret", "Canary/Value"])).toBe("new secret");
		expect(commandPath(["new", 5 as never])).toBe("new");
	});

	it("is unknown for no words or a first word no command has", () => {
		expect(commandPath([])).toBe("unknown");
		expect(commandPath(["nonsense"])).toBe("unknown");
		expect(commandPath(["/etc/passwd"])).toBe("unknown");
	});
});
