import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { templatesVersion } from "./templates-version.js";

let dir: string;
beforeEach(() => void (dir = mkdtempSync(join(tmpdir(), "tpl-version-"))));
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("templatesVersion", () => {
	it("reads the version", () => {
		writeFileSync(join(dir, "package.json"), '{"version":"1.2.3"}');
		expect(templatesVersion(dir)).toBe("1.2.3");
	});

	it("throws when there is no package.json or it is not JSON", () => {
		expect(() => templatesVersion(dir)).toThrow(/cannot read the templates version/);
		writeFileSync(join(dir, "package.json"), "nope");
		expect(() => templatesVersion(dir)).toThrow(/cannot read the templates version/);
	});

	it("throws when there is no version", () => {
		writeFileSync(join(dir, "package.json"), "{}");
		expect(() => templatesVersion(dir)).toThrow(/has no version/);
		writeFileSync(join(dir, "package.json"), '{"version":""}');
		expect(() => templatesVersion(dir)).toThrow(/has no version/);
	});
});
