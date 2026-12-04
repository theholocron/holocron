import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { templateFiles } from "./template-files.js";

let dir: string;
beforeEach(() => void (dir = mkdtempSync(join(tmpdir(), "tpl-files-"))));
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("templateFiles", () => {
	it("reads every file with a slash path, leaving node_modules out", () => {
		mkdirSync(join(dir, "src"));
		mkdirSync(join(dir, "node_modules"));
		writeFileSync(join(dir, "a.md"), "A");
		writeFileSync(join(dir, "src", "b.ts"), "B");
		writeFileSync(join(dir, "node_modules", "x.js"), "X");
		expect(templateFiles(dir)).toEqual({ "a.md": "A", "src/b.ts": "B" });
	});

	it("refuses a binary file", () => {
		writeFileSync(join(dir, "logo.png"), Buffer.from([0x89, 0, 1]));
		expect(() => templateFiles(dir)).toThrow(/logo\.png is a binary file/);
	});
});
