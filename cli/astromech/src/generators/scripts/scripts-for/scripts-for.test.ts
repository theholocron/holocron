import { describe, expect, it } from "vitest";

import { scriptsFor } from "./scripts-for.js";

const MONOREPO = { monorepo: true };

describe("scriptsFor in a monorepo", () => {
	const scripts = scriptsFor(
		{
			tasks: [
				"build",
				"typecheck",
				"test:unit",
				"lint:code",
				"lint:markdown",
				"lint:editorconfig",
				"lint:unused",
				"lint:commits",
				"scan:secrets",
				"scan:code",
				"format",
				"release",
				"validate:specs",
				"sync-repo",
				"deploy",
			],
		},
		undefined,
		MONOREPO
	);

	it("calls turbo for a package-scoped leaf, under its flat id", () => {
		expect(scripts["build"]).toBe("turbo run build");
		expect(scripts["typecheck"]).toBe("turbo run typecheck");
		expect(scripts["test:unit"]).toBe("turbo run test:unit");
		expect(scripts["lint:code"]).toBe("turbo run lint:code");
	});

	it("holds the tool's own command for a repo-scoped leaf, so it does not call itself", () => {
		expect(scripts["lint:markdown"]).toBe('markdownlint-cli2 "**/*.md"');
		expect(scripts["lint:editorconfig"]).toBe("editorconfig-checker");
		expect(scripts["lint:unused"]).toBe("knip");
		expect(scripts["scan:secrets"]).toBe("betterleaks fs --no-banner --confidence=medium --redact .");
		expect(scripts["format"]).toBe("prettier --write .");
	});

	it("calls turbo for each suite that has a leaf with a script", () => {
		expect(scripts["test"]).toBe("turbo run test");
		expect(scripts["lint"]).toBe("turbo run lint");
		expect(scripts["scan"]).toBe("turbo run scan");
	});

	it("writes nothing for a leaf with no local command", () => {
		for (const name of ["lint:commits", "scan:code", "release", "validate:specs", "sync-repo", "deploy"]) {
			expect(scripts).not.toHaveProperty(name);
		}
	});

	it("leaves out a suite none of whose configured leaves has a script", () => {
		expect(scriptsFor({ tasks: ["lint:commits", "scan:code"] }, undefined, MONOREPO)).toEqual({});
	});

	it("leaves out a task switched off for local runs", () => {
		expect(scriptsFor({ tasks: [{ name: "typecheck", local: false }] }, undefined, MONOREPO)).toEqual({});
	});

	it("writes nothing for an old dotted name, which is no task any more", () => {
		const scripts = scriptsFor({ tasks: ["test:unit", "sourceQuality.formatting"] }, undefined, MONOREPO);
		expect(scripts).toEqual({ "test:unit": "turbo run test:unit", test: "turbo run test" });
	});
});

describe("scriptsFor in a single package", () => {
	it("wraps `holocron run` for every task it can run, with the qualifier as a second word", () => {
		expect(
			scriptsFor({ tasks: ["test:unit", "lint:code", "lint:commits", "format", "typecheck", "scan:code"] })
		).toEqual({
			"test:unit": "holocron run test unit --",
			test: "holocron run test --",
			"lint:code": "holocron run lint code --",
			"lint:commits": "holocron run lint commits --",
			lint: "holocron run lint --",
			format: "holocron run format --",
			typecheck: "holocron run typecheck --",
		});
	});

	it("names a hyphen compound by its script spelling and keeps its hyphen in the task", () => {
		expect(scriptsFor({ tasks: ["sync-repo"] })).toEqual({ "sync:repo": "holocron run sync-repo --" });
	});

	it("writes no script for an old dotted name, and a suite script for the flat members", () => {
		expect(scriptsFor({ tasks: ["test:unit", "lint:code", "sourceQuality.formatting"] })).toEqual({
			"test:unit": "holocron run test unit --",
			"lint:code": "holocron run lint code --",
			test: "holocron run test --",
			lint: "holocron run lint --",
		});
	});

	it("is empty with no manifest", () => {
		expect(scriptsFor({})).toEqual({});
	});
});

describe("scriptsFor in a monorepo whose root is a workspace member too (#3075)", () => {
	const scripts = scriptsFor(
		{ tasks: ["typecheck", "test:unit", "lint:code", "lint:markdown", "format"] },
		undefined,
		{ monorepo: true, rootMember: true }
	);

	it("does not call turbo for a fanned-out task: the root's own script would call itself", () => {
		expect(scripts["lint:code"]).toBe("holocron run lint code --");
		expect(scripts["test:unit"]).toBe("holocron run test unit --");
		expect(scripts["typecheck"]).toBe("holocron run typecheck --");
	});

	it("keeps the tool's own command for a repo-scoped leaf", () => {
		expect(scripts["lint:markdown"]).toBe('markdownlint-cli2 "**/*.md"');
		expect(scripts["format"]).toBe("prettier --write .");
	});

	it("still calls turbo when the root is no member", () => {
		const out = scriptsFor({ tasks: ["lint:code"] }, undefined, { monorepo: true, rootMember: false });
		expect(out["lint:code"]).toBe("turbo run lint:code");
	});
});
