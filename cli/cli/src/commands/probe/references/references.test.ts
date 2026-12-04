import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import type { ProbeContext, ProbeRow } from "../../../plugin/index.js";
import { cloneArgs, removeScratch, textFiles } from "./clone-org.js";
import { findReferences, isCall, kindOf } from "./find-references.js";
import type { ScannedRepo } from "./references.type.js";
import { ciProbes } from "./references-probes.js";

const NEEDLE = "acme/.github/.github/";

function repo(name: string, files: Record<string, string>, isTemplate = false): ScannedRepo {
	return { name, isTemplate, files: () => Object.entries(files).map(([path, text]) => ({ path, text })) };
}

const REPOS = [
	repo(".github", { "workflow-templates/test.yml": `uses: ${NEEDLE}workflows/test.yml@main\n` }),
	repo("app", {
		".github/workflows/a.yml": `a\n  uses: ${NEEDLE}workflows/test.yml@main\n  uses: ${NEEDLE}actions/setup@main\n`,
		"README.md": `see ${NEEDLE}\n`,
		"clean.txt": "nothing\n",
	}),
	repo("quiet", { "x.txt": "nothing\n" }, true),
];

function context(args?: string[]) {
	const rows: ProbeRow[] = [];
	const ctx: ProbeContext = {
		...(args ? { args } : {}),
		dryRun: false,
		say: (row) => rows.push(row),
		write: async (_label, fn) => await fn(),
		cleanup: () => {},
		secret: () => {},
	};
	return { ctx, rows };
}

describe("kindOf", () => {
	it("tells a workflow from an action from anything else", () => {
		expect(kindOf(`uses: ${NEEDLE}workflows/x.yml@main`, NEEDLE)).toBe("workflow");
		expect(kindOf(`uses: ${NEEDLE}actions/setup@main`, NEEDLE)).toBe("action");
		expect(kindOf(`see ${NEEDLE}`, NEEDLE)).toBe("other");
	});
});

describe("isCall", () => {
	const ref = (file: string, text: string) => ({ repo: "app", file, line: 1, kind: "workflow" as const, text });

	it("is a `uses:` line in a YAML file, with or without a list dash", () => {
		expect(isCall(ref(".github/workflows/a.yml", `uses: ${NEEDLE}workflows/x.yml@main`))).toBe(true);
		expect(isCall(ref("action.yaml", `- uses: ${NEEDLE}actions/x@main`))).toBe(true);
	});

	it("is not a mention in a test, a doc, a spec or a comment", () => {
		expect(isCall(ref("a.test.ts", `uses: ${NEEDLE}workflows/x.yml@main`))).toBe(false);
		expect(isCall(ref("docs/a.md", `uses: ${NEEDLE}workflows/x.yml@main`))).toBe(false);
		expect(isCall(ref(".github/workflows/a.yml", `# was uses: ${NEEDLE}workflows/x.yml@main`))).toBe(false);
		expect(isCall(ref(".github/workflows/a.yml", `name: ${NEEDLE}`))).toBe(false);
	});
});

describe("findReferences", () => {
	it("returns each matching line with its file, line number and kind", () => {
		expect(findReferences(REPOS[1]!, NEEDLE)).toEqual([
			{
				repo: "app",
				file: ".github/workflows/a.yml",
				line: 2,
				kind: "workflow",
				text: `uses: ${NEEDLE}workflows/test.yml@main`,
			},
			{
				repo: "app",
				file: ".github/workflows/a.yml",
				line: 3,
				kind: "action",
				text: `uses: ${NEEDLE}actions/setup@main`,
			},
			{ repo: "app", file: "README.md", line: 1, kind: "other", text: `see ${NEEDLE}` },
		]);
	});

	it("returns nothing for a repository without the text", () => {
		expect(findReferences(REPOS[2]!, NEEDLE)).toEqual([]);
	});
});

describe("ci probes", () => {
	const probes = ciProbes("acme", () => REPOS);

	it("refs counts per repository, separates the host from the callers and fails on a live call (#2915)", async () => {
		const { ctx, rows } = context();
		await probes["refs"]!.run(ctx);
		expect(rows).toEqual([
			{ status: "heading", label: `References to ${NEEDLE}` },
			{ status: "info", label: ".github (host)", detail: "1 files: 1 workflow, 0 action, 0 other; 1 live calls" },
			{ status: "info", label: "app", detail: "2 files: 1 workflow, 1 action, 1 other; 2 live calls" },
			{ status: "info", label: "quiet", detail: "0 files: 0 workflow, 0 action, 0 other; 0 live calls" },
			{
				status: "fail",
				label: "2 live calls outside .github",
				detail: "more than the 0 allowed; 3 references in all (tests, docs and specs may name the path on purpose), 1 more inside .github",
			},
		]);
	});

	it("refs passes at the allowed maximum and fails above it", async () => {
		const over = context(["1"]);
		await probes["refs"]!.run(over.ctx);
		expect(over.rows.at(-1)).toMatchObject({ status: "fail", label: "2 live calls outside .github" });
		const at = context(["2"]);
		await probes["refs"]!.run(at.ctx);
		expect(at.rows.at(-1)).toMatchObject({ status: "ok", label: "2 live calls outside .github" });
	});

	it("refs passes with no live call, even when a doc or a test still names the path", async () => {
		const named = ciProbes("acme", () => [
			repo(".github", { ".github/workflows/x.yml": `uses: ${NEEDLE}workflows/x.yml@main\n` }),
			repo("docs", {
				"README.md": `uses: ${NEEDLE}workflows/x.yml@main\n`,
				"a.test.ts": `"uses: ${NEEDLE}actions/y@main"\n`,
			}),
		]);
		const { ctx, rows } = context();
		await named["refs"]!.run(ctx);
		expect(rows.at(-1)).toMatchObject({ status: "ok", label: "0 live calls outside .github" });
	});

	it("refs rejects a maximum that is not a number", async () => {
		const { ctx, rows } = context(["lots"]);
		await probes["refs"]!.run(ctx);
		expect(rows).toEqual([{ status: "fail", label: "`lots` is not a number", detail: "usage: ci refs [max]" }]);
		const negative = context(["-1"]);
		await probes["refs"]!.run(negative.ctx);
		expect(negative.rows[0]).toMatchObject({ status: "fail", label: "`-1` is not a number" });
	});

	it("ref-list prints every reference", async () => {
		const { ctx, rows } = context();
		await probes["ref-list"]!.run(ctx);
		expect(rows).toHaveLength(5);
		expect(rows[1]).toEqual({
			status: "info",
			label: "app:.github/workflows/a.yml:2",
			detail: `workflow: uses: ${NEEDLE}workflows/test.yml@main`,
		});
		expect(rows.at(-1)).toEqual({ status: "ok", label: "4 references" });
	});

	it("says so when the config has no org", async () => {
		const { ctx, rows } = context();
		await ciProbes(undefined, () => REPOS)["refs"]!.run(ctx);
		expect(rows).toEqual([{ status: "fail", label: "no org", detail: "the config has no org to scan" }]);
		const list = context();
		await ciProbes(undefined, () => REPOS)["ref-list"]!.run(list.ctx);
		expect(list.rows[0]).toMatchObject({ status: "fail", label: "no org" });
	});
});

describe("textFiles", () => {
	it("reads text files and skips .git, node_modules, binaries and large files", () => {
		const root = mkdtempSync(join(tmpdir(), "refs-test-"));
		mkdirSync(join(root, "sub"));
		mkdirSync(join(root, ".git"));
		mkdirSync(join(root, "node_modules"));
		writeFileSync(join(root, "a.txt"), "a");
		writeFileSync(join(root, "sub", "b.txt"), "b");
		writeFileSync(join(root, ".git", "c.txt"), "c");
		writeFileSync(join(root, "node_modules", "d.txt"), "d");
		writeFileSync(join(root, "bin.dat"), Buffer.from([1, 0, 2]));
		writeFileSync(join(root, "big.txt"), Buffer.alloc(5 * 1024 * 1024, "x"));
		const files = [...textFiles(root)].map((f) => f.path).sort();
		rmSync(root, { recursive: true, force: true });
		expect(files).toEqual(["a.txt", join("sub", "b.txt")]);
	});
});

describe("cloneArgs", () => {
	it("clones shallow and quiet, and runs none of the user's git hooks (#2913)", () => {
		const args = cloneArgs("acme", "app", "/tmp/refs-x/app");
		expect(args.slice(0, 4)).toEqual(["repo", "clone", "acme/app", "/tmp/refs-x/app"]);
		expect(args.slice(4)).toEqual(["--", "--depth", "1", "--quiet", "-c", "core.hooksPath=/dev/null"]);
	});
});

describe("removeScratch", () => {
	it("removes the directory, a tree and all", () => {
		const root = mkdtempSync(join(tmpdir(), "scratch-"));
		mkdirSync(join(root, "repo", ".git"), { recursive: true });
		writeFileSync(join(root, "repo", ".git", "tags"), "x");
		removeScratch(root);
		expect(() => rmSync(root)).toThrow(/ENOENT/);
	});

	it("asks for retries, so a file written back while it deletes does not fail the run (#2913)", () => {
		const remove = vi.fn();
		removeScratch("/tmp/refs-x", remove as never);
		expect(remove).toHaveBeenCalledWith(
			"/tmp/refs-x",
			expect.objectContaining({
				recursive: true,
				force: true,
				maxRetries: expect.any(Number),
				retryDelay: expect.any(Number),
			})
		);
		const options = remove.mock.calls[0]?.[1] as { maxRetries: number; retryDelay: number };
		expect(options.maxRetries).toBeGreaterThan(0);
		expect(options.retryDelay).toBeGreaterThan(0);
	});
});
