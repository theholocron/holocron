import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { RepoFileEntry } from "../repo-files/repo-files.type.js";
import { formatGeneratedFiles } from "./format-generated-files.js";

let root: string;

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), "format-generated-files-"));
	mkdirSync(join(root, "node_modules"));
	symlinkSync(
		dirname(createRequire(import.meta.url).resolve("prettier/package.json")),
		join(root, "node_modules", "prettier"),
		"dir"
	);
	writeFileSync(join(root, "package.json"), JSON.stringify({ prettier: { singleQuote: true } }));
});
afterEach(() => {
	rmSync(root, { recursive: true, force: true });
});

describe("formatGeneratedFiles", () => {
	it("formats the file entries and passes skipped entries and error entries through", async () => {
		const file: RepoFileEntry = { kind: "file", path: "a.yml", content: 'a: "x"\n', step: "s", syncStep: "s" };
		const skip: RepoFileEntry = { kind: "skip", step: "t", syncStep: "t", message: "m" };
		const error: RepoFileEntry = { kind: "error", step: "u", syncStep: "u", message: "e" };
		const result = await formatGeneratedFiles([file, skip, error], root);
		expect(result).toEqual([{ ...file, content: "a: 'x'\n" }, skip, error]);
		expect(file.content).toBe('a: "x"\n');
	});
});
