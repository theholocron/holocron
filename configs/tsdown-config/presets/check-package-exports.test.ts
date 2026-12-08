import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { checkPackageExports } from "./check-package-exports.js";

describe("checkPackageExports", () => {
	let dir: string;

	beforeEach(() => {
		dir = mkdtempSync(join(tmpdir(), "package-exports-"));
		mkdirSync(join(dir, "dist"));
	});

	afterEach(() => {
		rmSync(dir, { recursive: true });
	});

	const manifest = (fields: Record<string, unknown>) =>
		writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "x", ...fields }));
	const built = (...names: string[]) => names.forEach((n) => writeFileSync(join(dir, "dist", n), ""));

	it("passes when every path in exports exists", () => {
		built("index.mjs", "index.d.mts");
		manifest({
			exports: { ".": { types: "./dist/index.d.mts", import: "./dist/index.mjs", default: "./dist/index.mjs" } },
		});
		expect(() => checkPackageExports(dir)).not.toThrow();
	});

	it("fails and names each missing file, once", () => {
		built("index.mjs", "index.d.mts");
		manifest({
			exports: { ".": { types: "./dist/index.d.ts", import: "./dist/index.js", default: "./dist/index.js" } },
		});
		const err = (() => {
			try {
				checkPackageExports(dir);
			} catch (e) {
				return e;
			}
		})();
		expect((err as Error).message).toContain("./dist/index.d.ts, ./dist/index.js");
		expect((err as Error).message).not.toContain("index.js, ./dist/index.js");
		expect((err as Error).message).toContain("holocron#3136");
	});

	it("also checks main, module and types, and a subpath export", () => {
		built("index.mjs");
		manifest({
			main: "./dist/index.cjs",
			module: "./dist/index.mjs",
			types: "./dist/index.d.ts",
			exports: { "./lookup": "./dist/lookup.mjs" },
		});
		const message = (() => {
			try {
				checkPackageExports(dir);
			} catch (e) {
				return (e as Error).message;
			}
		})();
		for (const file of ["./dist/lookup.mjs", "./dist/index.cjs", "./dist/index.d.ts"])
			expect(message).toContain(file);
		expect(message).not.toContain("./dist/index.mjs,");
	});

	it("skips a pattern, ./package.json, a non-relative value and a package with no exports", () => {
		manifest({
			exports: { "./features/*": "./dist/features/*.mjs", "./package.json": "./package.json", "./x": "x.js" },
		});
		expect(() => checkPackageExports(dir)).not.toThrow();
		manifest({});
		expect(() => checkPackageExports(dir)).not.toThrow();
	});

	it("reads an array of fallbacks", () => {
		built("a.mjs");
		manifest({ exports: { ".": ["./dist/a.mjs", "./dist/b.mjs"] } });
		expect(() => checkPackageExports(dir)).toThrow(/b\.mjs/);
	});

	it("does nothing when the directory has no package.json", () => {
		expect(() => checkPackageExports(join(dir, "missing"))).not.toThrow();
	});

	it("rethrows a package.json it cannot parse", () => {
		writeFileSync(join(dir, "package.json"), "{ not json");
		expect(() => checkPackageExports(dir)).toThrow(SyntaxError);
	});
});
