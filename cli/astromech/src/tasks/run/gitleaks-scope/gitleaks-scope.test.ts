import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { realListIgnored } from "../../../utils/list-ignored/index.js";
import { gitleaksScopeConfig } from "./gitleaks-scope.js";

describe("gitleaksScopeConfig", () => {
	it("is undefined when git ignores nothing, so gitleaks keeps its own config discovery", () => {
		expect(gitleaksScopeConfig("/repo", [], () => true)).toBeUndefined();
	});

	it("extends the repo's .gitleaks.toml when there is one", () => {
		const toml = gitleaksScopeConfig("/repo", [".next/"], () => true)!;
		expect(toml).toContain('path = "/repo/.gitleaks.toml"');
		expect(toml).not.toContain("useDefault");
	});

	it("falls back to the default rules when the repo has no .gitleaks.toml", () => {
		expect(gitleaksScopeConfig("/repo", [".next/"], () => false)).toContain("useDefault = true");
	});

	it("allowlists a folder and everything in it, and a single file exactly, with regex characters escaped", () => {
		const toml = gitleaksScopeConfig("/repo", [".next/", "a.env"], () => false)!;
		expect(toml).toContain('"^\\\\.next/"');
		expect(toml).toContain('"^a\\\\.env$"');
	});
});

const gitleaks = spawnSync("gitleaks", ["version"]).status === 0;
const KEY = 'aws_secret_access_key = "wJalrXUtnFEMI/K7MDENG/bPxRfiCYzzzzzzzzzzzz"\n';

describe.skipIf(!gitleaks)("gitleaks against a real checkout (#3292)", () => {
	const dirs: string[] = [];
	afterEach(() => {
		for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
	});

	function repo(): string {
		const dir = mkdtempSync(join(tmpdir(), "scope-"));
		dirs.push(dir);
		execFileSync("git", ["init", "-q"], { cwd: dir });
		writeFileSync(join(dir, ".gitignore"), ".next/\n");
		for (const sub of [".next", "tracked", "untracked"]) mkdirSync(join(dir, sub));
		writeFileSync(join(dir, ".next", "chunk.js"), KEY);
		writeFileSync(join(dir, "tracked", "a.txt"), KEY);
		writeFileSync(join(dir, "untracked", "b.txt"), KEY);
		execFileSync("git", ["add", ".gitignore", "tracked"], { cwd: dir });
		return dir;
	}

	function scan(dir: string, scoped: boolean): string[] {
		const env = { ...process.env } as Record<string, string>;
		if (scoped) env["GITLEAKS_CONFIG_TOML"] = gitleaksScopeConfig(dir, realListIgnored(dir), () => false)!;
		const report = join(dir, "..", `${dirs.length}-${Math.random()}.json`);
		spawnSync("gitleaks", ["dir", "--no-banner", "-r", report, "-f", "json"], { cwd: dir, env });
		const out = existsSync(report) ? readFileSync(report, { encoding: "utf8" }) : "";
		rmSync(report, { force: true });
		return (JSON.parse(out || "[]") as { File: string }[]).map((f) => f.File).sort();
	}

	it("reports an ignored path without the scope, which is the bug", () => {
		expect(scan(repo(), false)).toContain(".next/chunk.js");
	});

	it("does not report a secret in an ignored path", () => {
		expect(scan(repo(), true)).not.toContain(".next/chunk.js");
	});

	it("still reports a secret in a tracked file and in an untracked file that is not ignored", () => {
		expect(scan(repo(), true)).toEqual(["tracked/a.txt", "untracked/b.txt"]);
	});
});
