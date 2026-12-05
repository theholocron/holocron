import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { templateFiles } from "./template-files.js";

let dir: string;
beforeEach(() => void (dir = mkdtempSync(join(tmpdir(), "tpl-files-"))));
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const summary = () => templateFiles(dir).map((f) => [f.path, f.mode, f.content.toString("utf8")]);

describe("templateFiles", () => {
	it("lists every file with a slash path, sorted, nested folders included, leaving .git and node_modules out", () => {
		mkdirSync(join(dir, "src", "deep"), { recursive: true });
		mkdirSync(join(dir, "node_modules"));
		mkdirSync(join(dir, ".git"));
		writeFileSync(join(dir, "b.md"), "B");
		writeFileSync(join(dir, "a.md"), "A");
		writeFileSync(join(dir, "src", "deep", "c.ts"), "C");
		writeFileSync(join(dir, "node_modules", "x.js"), "X");
		writeFileSync(join(dir, ".git", "HEAD"), "ref");
		expect(summary()).toEqual([
			["a.md", "100644", "A"],
			["b.md", "100644", "B"],
			["src/deep/c.ts", "100644", "C"],
		]);
	});

	it("marks a file the owner can execute 100755 and the others 100644", () => {
		writeFileSync(join(dir, "run.sh"), "#!/bin/sh\n");
		writeFileSync(join(dir, "plain.md"), "p");
		chmodSync(join(dir, "run.sh"), 0o755);
		chmodSync(join(dir, "plain.md"), 0o644);
		expect(summary()).toEqual([
			["plain.md", "100644", "p"],
			["run.sh", "100755", "#!/bin/sh\n"],
		]);
	});

	it("lists a symbolic link as 120000 with its target, and does not follow it, even to a folder", () => {
		mkdirSync(join(dir, "docs"));
		writeFileSync(join(dir, "docs", "inside.md"), "i");
		writeFileSync(join(dir, "AGENTS.md"), "rules");
		symlinkSync("AGENTS.md", join(dir, "CLAUDE.md"));
		symlinkSync("docs", join(dir, "link-to-folder"));
		symlinkSync("missing.md", join(dir, "dangling"));
		expect(summary()).toEqual([
			["AGENTS.md", "100644", "rules"],
			["CLAUDE.md", "120000", "AGENTS.md"],
			["dangling", "120000", "missing.md"],
			["docs/inside.md", "100644", "i"],
			["link-to-folder", "120000", "docs"],
		]);
	});

	it("keeps a binary file's bytes exactly", () => {
		const bytes = Buffer.from([0x89, 0x50, 0, 0xff, 0x0a]);
		writeFileSync(join(dir, "logo.png"), bytes);
		expect(templateFiles(dir)[0]?.content.equals(bytes)).toBe(true);
	});

	it("leaves out what is neither a file, a folder nor a link", () => {
		writeFileSync(join(dir, "a.md"), "A");
		expect(spawnSync("mkfifo", [join(dir, "pipe")]).status).toBe(0);
		expect(summary()).toEqual([["a.md", "100644", "A"]]);
	});

	it("is empty for an empty folder", () => {
		expect(templateFiles(dir)).toEqual([]);
	});
});
