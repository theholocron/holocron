import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { readPnpmVersion } from "./read-pnpm-version.js";

function repoWith(pkg: string | undefined): string {
	const dir = mkdtempSync(join(tmpdir(), "pnpm-version-"));
	mkdirSync(dir, { recursive: true });
	if (pkg !== undefined) writeFileSync(join(dir, "package.json"), pkg);
	return dir;
}

describe("readPnpmVersion", () => {
	it("reads the version of a pnpm packageManager, without its hash", () => {
		const dir = repoWith(JSON.stringify({ packageManager: "pnpm@10.34.4+sha512.8768be55" }));
		expect(readPnpmVersion(dir)).toBe("10.34.4");
	});

	it("is undefined for another package manager, no field, bad JSON or no file", () => {
		expect(readPnpmVersion(repoWith(JSON.stringify({ packageManager: "yarn@4.0.0" })))).toBeUndefined();
		expect(readPnpmVersion(repoWith("{}"))).toBeUndefined();
		expect(readPnpmVersion(repoWith("{ nope"))).toBeUndefined();
		expect(readPnpmVersion(repoWith(undefined))).toBeUndefined();
	});
});
