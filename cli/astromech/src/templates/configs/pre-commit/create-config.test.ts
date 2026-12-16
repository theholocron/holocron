import { describe, expect, it } from "vitest";

import { createConfig } from "./create-config.js";

describe("pre-commit createConfig", () => {
	it("starts with the shebang on line 1", () => {
		expect(createConfig()).toMatch(/^#!/);
		expect(createConfig().split("\n")[0]).toBe("#!/bin/sh");
	});

	it("includes the auto-generated header after the shebang", () => {
		const out = createConfig();
		expect(out).toContain("AUTO-GENERATED — do not edit directly");
		const shebangLine = out.indexOf("#!/bin/sh");
		const headerLine = out.indexOf("# AUTO-GENERATED");
		expect(headerLine).toBeGreaterThan(shebangLine);
	});

	it("scopes betterleaks to the staged patch, not the whole history", () => {
		const out = createConfig();
		expect(out).toContain("git diff --cached");
		expect(out).toContain("betterleaks stdin --git-diff --no-banner --confidence=medium --redact");
		// The comment names `betterleaks git` for context; the command line must not run it.
		expect(out).not.toMatch(/^betterleaks git\b/m);
		expect(out).not.toMatch(/gitleaks/i);
	});

	it("uses the repo's betterleaks.toml when there is one", () => {
		expect(createConfig()).toContain("--config betterleaks.toml");
	});

	it("skips the scan, with a notice, when betterleaks is not on PATH", () => {
		expect(createConfig()).toContain("command -v betterleaks");
		expect(createConfig()).toContain("skipping the secret scan");
	});

	it("aborts the commit when betterleaks finds a secret", () => {
		const out = createConfig();
		expect(out).toContain("Secrets detected by betterleaks");
		expect(out).toContain("exit 1");
	});

	it("runs lint-staged with the shared config", () => {
		expect(createConfig()).toContain("npx lint-staged --config @theholocron/lint-staged-config");
	});
});
