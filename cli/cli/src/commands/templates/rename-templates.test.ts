// The tests run on the Node the repo pins (26); the 22.0 floor is for consumers of the packages.
// eslint-disable-next-line n/no-unsupported-features/node-builtins
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("node:child_process", () => ({
	execFileSync: vi.fn(),
	spawnSync: vi.fn(() => ({ status: 0, error: undefined })),
}));

import { runNew } from "../new/index.js";

const templatesDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../../templates");
const types = readdirSync(templatesDir).filter((d) => statSync(path.join(templatesDir, d)).isDirectory());
const SKIP = new Set(["node_modules", ".git", "dist", ".turbo"]);

function files(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
		SKIP.has(e.name) ? [] : e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]
	);
}

function manifestNames(dir: string): string[] {
	return files(dir)
		.filter((f) => path.basename(f) === "package.json")
		.map((f) => (JSON.parse(readFileSync(f, "utf8")) as { name?: string }).name ?? "");
}

const roots: string[] = [];
afterEach(() => {
	for (const r of roots.splice(0)) rmSync(r, { recursive: true, force: true });
});

/** Runs `new repo` over a copy of the real template folder; the fake `gh repo create` is the copy. */
async function rename(type: string, options: { scope?: string }): Promise<string> {
	const cwd = mkdtempSync(path.join(tmpdir(), "holocron-rename-"));
	roots.push(cwd);
	await runNew({
		type,
		name: "my-repo",
		cwd,
		org: "acme",
		scope: options.scope,
		noVerify: true,
		// A `gh` that is logged in and sees a template repository, so the preflight asks GitHub nothing.
		gh: () => ({ status: 0, stdout: "true\n" }),
		print: () => {},
		exec: (cmd, args) => {
			if (cmd === "gh" && args[1] === "create") {
				cpSync(path.join(templatesDir, type), path.join(cwd, "my-repo"), {
					recursive: true,
					verbatimSymlinks: true,
				});
			}
		},
	});
	return path.join(cwd, "my-repo");
}

describe.each(types)("new repo over the %s template", (type) => {
	const own = manifestNames(path.join(templatesDir, type)).filter((n) => n.startsWith("@theholocron/"));

	it("leaves none of the template's package names and moves them to the org's scope", async () => {
		const repo = await rename(type, {});
		for (const file of files(repo)) {
			const text = readFileSync(file, "utf8");
			for (const name of own) expect(text, `${file} still has ${name}`).not.toContain(name);
			expect(text, `${file} still has ${type}-template`).not.toContain(`${type}-template`);
		}
		expect(manifestNames(repo).every((n) => n.startsWith("@acme/"))).toBe(true);
	});

	it("takes --scope instead of the org", async () => {
		const repo = await rename(type, { scope: "@widgets" });
		expect(manifestNames(repo).every((n) => n.startsWith("@widgets/"))).toBe(true);
	});
});
