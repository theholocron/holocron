import { describe, expect, it } from "vitest";

import { betterleaksScopeConfig } from "./betterleaks-scope.js";

describe("betterleaksScopeConfig", () => {
	it("is undefined when git ignores nothing and the repo has no config, so betterleaks keeps its built-in rules", () => {
		expect(betterleaksScopeConfig("/repo", [], () => false)).toBeUndefined();
	});

	it("extends the repo's betterleaks.toml when there is one, even with nothing ignored", () => {
		const toml = betterleaksScopeConfig("/repo", [], () => true)!;
		expect(toml).toContain('path = "/repo/betterleaks.toml"');
		expect(toml).not.toContain("prefilter");
	});

	it("extends the repo's betterleaks.toml and skips what git ignores", () => {
		const toml = betterleaksScopeConfig("/repo", [".next/"], () => true)!;
		expect(toml).toContain('path = "/repo/betterleaks.toml"');
		expect(toml).toContain("prefilter = '''matchesAny(attributes[\"path\"], [");
		expect(toml).toContain("`^(\\./)?\\.next/`");
	});

	it("falls back to the built-in rules when the repo has no betterleaks.toml", () => {
		expect(betterleaksScopeConfig("/repo", [".next/"], () => false)).toContain("useDefault = true");
	});

	it("matches a folder by its prefix and a file exactly", () => {
		const toml = betterleaksScopeConfig("/repo", [".next/", "a.env"], () => false)!;
		expect(toml).toContain("`^(\\./)?\\.next/`");
		expect(toml).toContain("`^(\\./)?a\\.env$`");
	});

	it("leaves out a path that would end the raw string", () => {
		const toml = betterleaksScopeConfig("/repo", ["a`b", "ok/"], () => false)!;
		expect(toml).not.toContain("a`b");
		expect(toml).toContain("`^(\\./)?ok/`");
	});
});
