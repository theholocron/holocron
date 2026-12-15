import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { realListIgnored } from "./list-ignored.js";

describe("realListIgnored", () => {
	it("lists an ignored folder once and an ignored file by name, and leaves tracked files out", () => {
		const dir = mkdtempSync(join(tmpdir(), "ignored-"));
		try {
			execFileSync("git", ["init", "-q"], { cwd: dir });
			writeFileSync(join(dir, ".gitignore"), ".next/\n*.log\n");
			mkdirSync(join(dir, ".next"));
			writeFileSync(join(dir, ".next", "x.js"), "");
			writeFileSync(join(dir, "a.log"), "");
			writeFileSync(join(dir, "src.ts"), "");
			expect(realListIgnored(dir).sort()).toEqual([".next/", "a.log"]);
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	});

	it("is empty outside a git checkout", () => {
		const dir = mkdtempSync(join(tmpdir(), "nogit-"));
		try {
			expect(realListIgnored(dir)).toEqual([]);
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	});
});
