import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { formatGeneratedText } from "./format-generated-text.js";

const CRON = 'on:\n  schedule:\n    - cron: "0 0 * * 1"\n';
const CRON_SINGLE = "on:\n  schedule:\n    - cron: '0 0 * * 1'\n";

let root: string;

/** Makes the real Prettier (the one this package's tests resolve) resolvable from the temporary repo. */
function installPrettier(): void {
	const prettierDir = dirname(createRequire(import.meta.url).resolve("prettier/package.json"));
	mkdirSync(join(root, "node_modules"), { recursive: true });
	symlinkSync(prettierDir, join(root, "node_modules", "prettier"), "dir");
}

function write(path: string, text: string): void {
	mkdirSync(dirname(join(root, path)), { recursive: true });
	writeFileSync(join(root, path), text);
}

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), "format-generated-"));
});
afterEach(() => {
	rmSync(root, { recursive: true, force: true });
});

describe("formatGeneratedText", () => {
	it("returns the generated text when the repo has no Prettier", async () => {
		write("package.json", JSON.stringify({ prettier: { singleQuote: true } }));
		expect(await formatGeneratedText({ root, path: ".github/workflows/a.yml", content: CRON })).toBe(CRON);
	});

	it("formats a quoted YAML scalar the way a repo with singleQuote does", async () => {
		installPrettier();
		write("package.json", JSON.stringify({ prettier: { singleQuote: true } }));
		expect(await formatGeneratedText({ root, path: ".github/workflows/a.yml", content: CRON })).toBe(CRON_SINGLE);
	});

	it("keeps double quotes under a config that does not ask for single ones", async () => {
		installPrettier();
		write("package.json", JSON.stringify({ prettier: { semi: false } }));
		expect(await formatGeneratedText({ root, path: ".github/workflows/a.yml", content: CRON })).toBe(CRON);
	});

	it("applies the repo's overrides and .editorconfig for the file's own path", async () => {
		installPrettier();
		write(
			".prettierrc.json",
			JSON.stringify({ printWidth: 40, overrides: [{ files: "*.yml", options: { singleQuote: true } }] })
		);
		write(".editorconfig", "root = true\n\n[*.json]\nindent_style = tab\n");
		const json = '{"dependsOn":["lint:code","lint:data","lint:unused"]}\n';
		expect(await formatGeneratedText({ root, path: "turbo.json", content: json })).toBe(
			'{\n\t"dependsOn": [\n\t\t"lint:code",\n\t\t"lint:data",\n\t\t"lint:unused"\n\t]\n}\n'
		);
		expect(await formatGeneratedText({ root, path: "a.yml", content: CRON })).toBe(CRON_SINGLE);
	});

	it("returns a file Prettier cannot parse as it was", async () => {
		installPrettier();
		write("package.json", JSON.stringify({ prettier: { singleQuote: true } }));
		const broken = "on: [unclosed\n  - cron: 'x\n";
		expect(await formatGeneratedText({ root, path: "broken.yml", content: broken })).toBe(broken);
	});

	it("returns a file with no Prettier parser as it was", async () => {
		installPrettier();
		const script = "#!/usr/bin/env sh\necho   hi\n";
		expect(await formatGeneratedText({ root, path: ".husky/pre-commit", content: script })).toBe(script);
	});

	it("leaves a hand-maintained file alone", async () => {
		installPrettier();
		write("package.json", JSON.stringify({ prettier: { singleQuote: true } }));
		const text = `# HAND-MAINTAINED\n${CRON}`;
		expect(await formatGeneratedText({ root, path: ".github/workflows/a.yml", content: text })).toBe(text);
	});

	it("leaves the files that merge into a hand-written one alone", async () => {
		installPrettier();
		write("package.json", JSON.stringify({ prettier: { printWidth: 20 } }));
		const text = "# Title\n\nA   long line of the repo's own words that Prettier would wrap at twenty columns.\n";
		expect(await formatGeneratedText({ root, path: "AGENTS.md", content: text })).toBe(text);
		expect(await formatGeneratedText({ root, path: ".claude/settings.json", content: '{"a":1}' })).toBe('{"a":1}');
	});

	it("leaves a file the repo's .prettierignore or .gitignore names alone", async () => {
		installPrettier();
		write("package.json", JSON.stringify({ prettier: { singleQuote: true } }));
		write(".prettierignore", "codecov.yml\n");
		write(".gitignore", "other.yml\n");
		expect(await formatGeneratedText({ root, path: "codecov.yml", content: CRON })).toBe(CRON);
		expect(await formatGeneratedText({ root, path: "other.yml", content: CRON })).toBe(CRON);
	});

	it("returns the text when Prettier throws", async () => {
		mkdirSync(join(root, "node_modules", "prettier"), { recursive: true });
		write(
			"node_modules/prettier/index.js",
			"exports.format = () => { throw new Error('boom'); };\nexports.resolveConfig = () => null;\nexports.getFileInfo = () => ({ ignored: false, inferredParser: 'yaml' });\n"
		);
		write("node_modules/prettier/package.json", JSON.stringify({ name: "prettier", main: "index.js" }));
		expect(await formatGeneratedText({ root, path: "a.yml", content: CRON })).toBe(CRON);
	});

	it("returns the text when the module found is not Prettier's API", async () => {
		mkdirSync(join(root, "node_modules", "prettier"), { recursive: true });
		write("node_modules/prettier/index.js", "exports.format = 1;\n");
		write("node_modules/prettier/package.json", JSON.stringify({ name: "prettier", main: "index.js" }));
		expect(await formatGeneratedText({ root, path: "a.yml", content: CRON })).toBe(CRON);
	});

	it("is deterministic and idempotent", async () => {
		installPrettier();
		write("package.json", JSON.stringify({ prettier: { singleQuote: true } }));
		const input = { root, path: ".github/workflows/a.yml", content: CRON };
		const first = await formatGeneratedText(input);
		expect(await formatGeneratedText(input)).toBe(first);
		expect(await formatGeneratedText({ ...input, content: first })).toBe(first);
	});
});
