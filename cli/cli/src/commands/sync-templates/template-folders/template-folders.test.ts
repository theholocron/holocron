import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { templateFolders } from "./template-folders.js";

let dir: string;
beforeEach(() => void (dir = mkdtempSync(join(tmpdir(), "tpl-folders-"))));
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("templateFolders", () => {
	it("lists the subfolders, sorted, and leaves the group's own files and hidden or vendored folders out", () => {
		for (const d of ["react", "node", ".turbo", "node_modules"]) mkdirSync(join(dir, d));
		writeFileSync(join(dir, "package.json"), "{}");
		writeFileSync(join(dir, "README.md"), "x");
		expect(templateFolders(dir)).toEqual(["node", "react"]);
	});

	it("is empty when there is no templates folder", () => {
		expect(templateFolders(join(dir, "missing"))).toEqual([]);
	});

	it("passes any other read failure through", () => {
		writeFileSync(join(dir, "file"), "x");
		expect(() => templateFolders(join(dir, "file"))).toThrow();
	});
});
