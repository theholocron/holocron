import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { DCO_CHECK } from "@theholocron/astromech";
import { afterEach, describe, expect, it } from "vitest";

import { resolveConfig } from "../../config/index.js";
import { requiredChecksFor } from "./required-checks-for.js";

const config = (raw: Record<string, unknown>) =>
	resolveConfig({ name: "demo", providers: {}, ...raw } as Parameters<typeof resolveConfig>[0]);

const dirs: string[] = [];
afterEach(() => {
	for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** A repo root; one that serves the reusables has the `ci` package. */
function repo(hosting: boolean): string {
	const dir = mkdtempSync(join(tmpdir(), "required-checks-for-"));
	dirs.push(dir);
	if (hosting) {
		mkdirSync(join(dir, "ci"));
		writeFileSync(join(dir, "ci", "package.json"), JSON.stringify({ name: "@theholocron/ci" }));
	}
	return dir;
}

const REQUIRED = { tasks: [{ name: "typecheck", required: true }] };

describe("requiredChecksFor", () => {
	it("lists DCO and each required task's check one by one in a repo that does not host the reusables", () => {
		const checks = requiredChecksFor(config(REQUIRED), repo(false));
		expect(checks).not.toContain("ci / Required checks");
		expect(checks[0]).toBe(DCO_CHECK);
		expect(checks.length).toBeGreaterThan(1);
	});

	it("leaves DCO out with `ci.dco: false`, in a repo that hosts the reusables or not (#3315)", () => {
		const off = { ...REQUIRED, ci: { dco: false } };
		expect(requiredChecksFor(config(off), repo(false))).not.toContain(DCO_CHECK);
		expect(requiredChecksFor(config({ ...off, ci: { dco: false, aggregate: "actions" } }), repo(true))).toEqual([
			"ci / Required checks",
		]);
	});

	it("lists extraRequiredChecks itself in a repo that does not host the reusables", () => {
		const checks = requiredChecksFor(config({ ...REQUIRED, extraRequiredChecks: ["Other / Check"] }), repo(false));
		expect(checks).toContain("Other / Check");
	});

	it("requires the ci aggregate and DCO in the repo that serves the reusables", () => {
		expect(requiredChecksFor(config(REQUIRED), repo(true))).toEqual(["ci / Required checks", DCO_CHECK]);
	});

	it("lists each check on its own with ci.aggregate none, even where the reusables are hosted", () => {
		const checks = requiredChecksFor(config({ ...REQUIRED, ci: { aggregate: "none" } }), repo(true));
		expect(checks).not.toContain("ci / Required checks");
		expect(checks.length).toBeGreaterThan(1);
	});

	it("is the list the repo writes down, when it writes one", () => {
		const checks = requiredChecksFor(
			config({ ...REQUIRED, repo: { requiredChecks: ["b / x", "a / y"] } }),
			repo(true)
		);
		expect(checks).toEqual(["b / x", "a / y"]);
	});

	it("lists a required coverage status itself when there is no aggregate to wait on it", () => {
		const statusContexts = [{ name: "cov/patch", required: true }];
		expect(requiredChecksFor(config(REQUIRED), repo(false), statusContexts)).toContain("cov/patch");
		expect(requiredChecksFor(config(REQUIRED), repo(true), statusContexts)).toEqual([
			"ci / Required checks",
			DCO_CHECK,
		]);
	});
});
