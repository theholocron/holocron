import {
	lstatSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	readlinkSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { copyTree } from "./copy-tree.js";

let work: string;

beforeEach(() => {
	work = mkdtempSync(join(tmpdir(), "copy-tree-"));
});
afterEach(() => {
	rmSync(work, { recursive: true, force: true });
});

describe("copyTree", () => {
	it("copies files, folders and symlinks as they are", () => {
		const from = join(work, "from");
		mkdirSync(join(from, "sub"), { recursive: true });
		writeFileSync(join(from, "a.txt"), "a");
		writeFileSync(join(from, "sub", "b.txt"), "b");
		symlinkSync("a.txt", join(from, "link"));

		const to = join(work, "to");
		copyTree(from, to);

		expect(readFileSync(join(to, "a.txt"), "utf8")).toBe("a");
		expect(readFileSync(join(to, "sub", "b.txt"), "utf8")).toBe("b");
		expect(lstatSync(join(to, "link")).isSymbolicLink()).toBe(true);
		expect(readlinkSync(join(to, "link"))).toBe("a.txt");
	});
});
