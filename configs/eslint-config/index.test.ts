import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { Linter } from "eslint";
import { afterEach, describe, expect, it } from "vitest";

import libraryDefault from "./bundles/library.js";
import { library } from "./bundles/library.js";
import { nextApp } from "./bundles/next-app.js";
import { nodeApp } from "./bundles/node-app.js";
import { reactApp } from "./bundles/react-app.js";
import { base } from "./configs/base.js";
import { next } from "./configs/next.js";
import { node } from "./configs/node.js";
import { packageJson } from "./configs/package-json.js";
import { react } from "./configs/react.js";
import { storybook } from "./configs/storybook.js";
import { typescript } from "./configs/typescript.js";

describe("eslint-config — individual configs", () => {
	it("base() returns a non-empty flat config array", () => {
		const config = base();
		expect(Array.isArray(config)).toBe(true);
		expect(config.length).toBeGreaterThan(0);
	});

	it("base() includes the docs/src n/no-extraneous-import exception unconditionally", () => {
		const config = base();
		const docsSrc = config.find((c) => "name" in c && c.name === "@theholocron/docs-src");
		expect(docsSrc).toBeDefined();
		expect(docsSrc?.files).toContain("docs/src/**");
		expect(docsSrc?.rules?.["n/no-extraneous-import"]).toBe("off");
	});

	it("base() walks up from cwd to find the repo's .gitignore even when cwd is a nested package directory", () => {
		// packages/eslint-config has no .gitignore of its own — the repo ROOT
		// (configs/.gitignore) does. This is exactly the shape astromech's
		// resolver invokes eslint in for per-package fan-out (config-resolution
		// workstream, #676 in theholocron/holocron): cwd is the package
		// directory, not the repo root. A cwd-only check used to miss this
		// entirely — discovered when it let real dist/coverage build output
		// get linted in theholocron/clients#348.
		const config = base();
		const gitignore = config.find((c) => "name" in c && c.name === "@theholocron/gitignore");
		expect(gitignore).toBeDefined();
		expect(gitignore?.ignores).toContain("**/dist");
	});

	describe("base() with a .gitignore present", () => {
		let tmpDir: string | undefined;
		let originalCwd: string;

		afterEach(() => {
			process.chdir(originalCwd);
			if (tmpDir) rmSync(tmpDir, { recursive: true, force: true });
			tmpDir = undefined;
		});

		it("includes an @theholocron/gitignore config derived from cwd's own .gitignore", () => {
			originalCwd = process.cwd();
			tmpDir = mkdtempSync(join(tmpdir(), "eslint-config-gitignore-"));
			writeFileSync(join(tmpDir, ".gitignore"), "dist/\ncoverage/\n");
			process.chdir(tmpDir);

			const config = base();
			const gitignore = config.find((c) => "name" in c && c.name === "@theholocron/gitignore");
			expect(gitignore).toBeDefined();
			expect(gitignore?.ignores).toContain("**/dist/");
		});

		it("adds no gitignore config when nothing between cwd and the filesystem root has a .gitignore or .git", () => {
			originalCwd = process.cwd();
			tmpDir = mkdtempSync(join(tmpdir(), "eslint-config-no-gitignore-"));
			process.chdir(tmpDir);

			const config = base();
			const gitignore = config.find((c) => "name" in c && c.name === "@theholocron/gitignore");
			expect(gitignore).toBeUndefined();
		});

		it("finds a .gitignore in a parent directory when cwd itself has none", () => {
			originalCwd = process.cwd();
			tmpDir = mkdtempSync(join(tmpdir(), "eslint-config-gitignore-parent-"));
			writeFileSync(join(tmpDir, ".gitignore"), "dist/\ncoverage/\n");
			const nested = join(tmpDir, "packages", "some-package");
			mkdirSync(nested, { recursive: true });
			process.chdir(nested);

			const config = base();
			const gitignore = config.find((c) => "name" in c && c.name === "@theholocron/gitignore");
			expect(gitignore).toBeDefined();
			expect(gitignore?.ignores).toContain("**/dist/");
		});

		it("stops at a .git directory and doesn't walk past the repo root", () => {
			originalCwd = process.cwd();
			tmpDir = mkdtempSync(join(tmpdir(), "eslint-config-gitignore-boundary-"));
			// A .gitignore OUTSIDE the repo root must never be picked up —
			// only .git marks where the walk is allowed to stop searching.
			writeFileSync(join(tmpDir, ".gitignore"), "should-not-be-found/\n");
			const repoRoot = join(tmpDir, "repo");
			mkdirSync(join(repoRoot, ".git"), { recursive: true });
			const nested = join(repoRoot, "packages", "some-package");
			mkdirSync(nested, { recursive: true });
			process.chdir(nested);

			const config = base();
			expect(config.some((c) => "name" in c && c.name === "@theholocron/gitignore")).toBe(false);
		});
	});

	it("typescript() returns a non-empty flat config array", () => {
		const config = typescript();
		expect(Array.isArray(config)).toBe(true);
		expect(config.length).toBeGreaterThan(0);
	});

	describe("typescript() is type-aware (#851)", () => {
		const config = typescript();
		const rulesOf = (name: string) =>
			config.filter((c) => c.name === name).flatMap((c) => Object.entries(c.rules ?? {}));

		it("keeps the rules that need no type information for every file, as before", () => {
			const untyped = config.filter((c) => c.files === undefined && c.rules);
			expect(untyped.some((c) => "@typescript-eslint/no-unused-vars" in (c.rules ?? {}))).toBe(true);
		});

		it("turns on the type-checked rules for TypeScript files only, through the project service", () => {
			const typed = config.filter(
				(c) =>
					c.rules?.["@typescript-eslint/no-floating-promises"] !== undefined &&
					c.rules["@typescript-eslint/no-floating-promises"] !== "off"
			);
			expect(typed.length).toBeGreaterThan(0);
			for (const c of typed) expect(c.files).toEqual(["**/*.ts", "**/*.tsx", "**/*.mts", "**/*.cts"]);
			const service = config.find((c) => c.name === "@theholocron/typescript");
			expect(service?.languageOptions?.parserOptions).toMatchObject({ projectService: true });
		});

		it("lints tool config, declaration, example and test files without type information", () => {
			const untyped = config.find((c) => c.name === "@theholocron/typescript/untyped");
			expect(untyped?.files).toEqual(
				expect.arrayContaining([
					"**/*.config.{ts,mts,cts}",
					"**/vitest.*.ts",
					"**/.holocron/**/*.ts",
					"**/*.d.ts",
					"**/*.{test,spec}.{ts,tsx,mts,cts}",
				])
			);
			expect(untyped?.rules).toMatchObject({ "@typescript-eslint/no-floating-promises": "off" });
		});

		it("turns off the rules whose findings here are noise, and keeps the underscore rule for unused names", () => {
			const rules = Object.fromEntries(rulesOf("@theholocron/typescript"));
			expect(rules).toMatchObject({
				"@typescript-eslint/require-await": "off",
				"@typescript-eslint/unbound-method": "off",
				"@typescript-eslint/no-base-to-string": "off",
				"@typescript-eslint/no-redundant-type-constituents": "off",
			});
			expect(rules["@typescript-eslint/no-unused-vars"]).toEqual([
				"error",
				{ argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
			]);
		});
	});

	it("node() returns a non-empty flat config array", () => {
		const config = node();
		expect(Array.isArray(config)).toBe(true);
		expect(config.length).toBeGreaterThan(0);
	});

	it("node() pins no-unsupported-features/node-builtins to the org-wide >=22 floor explicitly -- never relies on package.json auto-detection", () => {
		// recommended-module's own default auto-detects engines.node by walking
		// up from the linted file to a real package.json on disk -- that can't
		// work when Sentinel's Bucket 1 static-analysis check lints fetched PR
		// content in-memory (holocron#849), which silently fell back to a
		// conservative default and flagged long-stable globals (Request/
		// Response) as unsupported (holocron#858/#859).
		const linter = new Linter({ configType: "flat" });
		const code = 'export function handler() { return new Response("ok"); }\n';
		const results = linter.verify(code, node() as Parameters<Linter["verify"]>[1], { filename: "handler.ts" });
		expect(results.some((m) => m.ruleId === "n/no-unsupported-features/node-builtins")).toBe(false);
	});

	it("node() pins no-unsupported-features/es-builtins to the same floor, so Object.hasOwn is not flagged by an in-memory run", () => {
		// No package.json above the file or the working directory, as in the in-memory run: the rule has no `engines.node` to read.
		const linter = new Linter({ configType: "flat", cwd: "/no-such-dir" });
		const code = "export const has = (o, k) => Object.hasOwn(o, k);\n";
		const results = linter.verify(code, node() as Parameters<Linter["verify"]>[1], {
			filename: "/no-such-dir/has.js",
		});
		expect(results.some((m) => m.ruleId === "n/no-unsupported-features/es-builtins")).toBe(false);
	});

	it("node() keeps es-builtins enabled as an error at the pinned floor, and it reports under the in-memory setup", () => {
		const rules = node().flatMap((c) => Object.entries(c.rules ?? {}));
		expect(rules.filter(([k]) => k === "n/no-unsupported-features/es-builtins").at(-1)?.[1]).toEqual([
			"error",
			{ version: ">=22.0.0" },
		]);
		// The same code is reported once the floor is lowered, so the pass above is not a disabled or absent rule.
		const lowered = [
			...node(),
			{ rules: { "n/no-unsupported-features/es-builtins": ["error", { version: ">=16.0.0" }] } },
		] as Parameters<Linter["verify"]>[1];
		const linter = new Linter({ configType: "flat", cwd: "/no-such-dir" });
		const results = linter.verify("export const has = (o, k) => Object.hasOwn(o, k);\n", lowered, {
			filename: "/no-such-dir/has.js",
		});
		expect(results.some((m) => m.ruleId === "n/no-unsupported-features/es-builtins")).toBe(true);
	});

	it("react() returns a non-empty flat config array", () => {
		const config = react();
		expect(Array.isArray(config)).toBe(true);
		expect(config.length).toBeGreaterThan(0);
	});

	it("react() config runs without throwing on ESLint v10 context API", () => {
		const linter = new Linter({ configType: "flat" });
		expect(() => linter.verify("const x = 1;", react() as Parameters<Linter["verify"]>[1])).not.toThrow();
	});
});

describe("eslint-config — react hooks, React version and next-env.d.ts", () => {
	const ruleSeverity = (configs: Linter.Config[], rule: string): unknown =>
		configs.flatMap((c) => (c.rules && rule in c.rules ? [c.rules[rule]] : [])).at(-1);

	it("react() runs rules-of-hooks as an error and exhaustive-deps as a warning", () => {
		const config = react() as Linter.Config[];
		expect(config.some((c) => c.plugins && "react-hooks" in c.plugins)).toBe(true);
		expect(ruleSeverity(config, "react-hooks/rules-of-hooks")).toBe("error");
		expect(ruleSeverity(config, "react-hooks/exhaustive-deps")).toBe("warn");
	});

	it("react() does not turn on the React Compiler rules", () => {
		expect(ruleSeverity(react() as Linter.Config[], "react-hooks/purity")).toBeUndefined();
	});

	it("react() detects the React version", () => {
		const settings = (react() as Linter.Config[]).flatMap((c) => (c.settings ? [c.settings] : []));
		expect(settings.some((s) => (s as { react?: { version?: string } }).react?.version === "detect")).toBe(true);
	});

	it("react() reports a hook called conditionally", () => {
		const linter = new Linter({ configType: "flat" });
		const messages = linter.verify(
			"export function A({ ok }) { if (ok) { useThing(); } return null; }\n",
			react() as Parameters<Linter["verify"]>[1],
			{ filename: "a.jsx" }
		);
		expect(messages.some((m) => m.ruleId === "react-hooks/rules-of-hooks" && m.severity === 2)).toBe(true);
	});

	it("react-app and next-app carry the hooks rules", () => {
		// the Storybook preset turns rules-of-hooks off for stories only, so look for the first setting, the one react() makes
		const everywhere = (configs: Linter.Config[], rule: string): unknown =>
			configs.find((c) => c.rules && rule in c.rules)?.rules?.[rule];
		expect(everywhere(reactApp() as Linter.Config[], "react-hooks/rules-of-hooks")).toBe("error");
		expect(everywhere(nextApp() as Linter.Config[], "react-hooks/exhaustive-deps")).toBe("warn");
	});

	it("next() ignores the generated next-env.d.ts", () => {
		const ignores = (next() as Linter.Config[]).flatMap((c) => (c.ignores ? c.ignores : []));
		expect(ignores).toContain("**/next-env.d.ts");
	});
});

describe("eslint-config — package-json config", () => {
	it("packageJson() returns a non-empty flat config array", () => {
		const config = packageJson();
		expect(Array.isArray(config)).toBe(true);
		expect(config.length).toBeGreaterThan(0);
	});

	it("packageJson() targets package.json files", () => {
		const config = packageJson();
		const files = config.flatMap((c) => ("files" in c ? (c.files as string[]) : []));
		expect(files.some((f) => f.includes("package.json"))).toBe(true);
	});

	it("packageJson() disables dependency-version-range", () => {
		const config = packageJson();
		const rules = config.flatMap((c) => ("rules" in c ? Object.entries(c.rules ?? {}) : []));
		expect(rules.some(([k, v]) => k === "package-json/dependency-version-range" && v === "off")).toBe(true);
	});

	it("packageJson() disables the n built-ins rules, which need a global scope the JSON parser lacks", () => {
		const config = packageJson();
		const rules = config.flatMap((c) => ("rules" in c ? Object.entries(c.rules ?? {}) : []));
		for (const rule of ["node-builtins", "es-builtins"]) {
			expect(rules.some(([k, v]) => k === `n/no-unsupported-features/${rule}` && v === "off")).toBe(true);
		}
	});

	it("packageJson() disables no-wildcard-dependencies", () => {
		const config = packageJson();
		const rules = config.flatMap((c) => ("rules" in c ? Object.entries(c.rules ?? {}) : []));
		expect(rules.some(([k, v]) => k === "package-json/no-wildcard-dependencies" && v === "off")).toBe(true);
	});
});

describe("eslint-config — storybook config", () => {
	it("disables storybook/no-uninstalled-addons (crashes pnpm lint in monorepos — configs#449)", () => {
		const config = storybook();
		const rules = config.flatMap((c) => ("rules" in c ? Object.entries(c.rules ?? {}) : []));
		expect(rules.some(([k, v]) => k === "storybook/no-uninstalled-addons" && v === "off")).toBe(true);
	});
});

describe("eslint-config — bundles", () => {
	it("library() returns a non-empty flat config array", () => {
		const config = library();
		expect(Array.isArray(config)).toBe(true);
		expect(config.length).toBeGreaterThan(0);
	});

	it("library() includes a config named @theholocron/library", () => {
		const config = library();
		expect(config.some((c) => "name" in c && c.name === "@theholocron/library")).toBe(true);
	});

	it("library() config runs without throwing on ESLint v10 context API", () => {
		const linter = new Linter({ configType: "flat" });
		expect(() => linter.verify("const x = 1;\n", library() as Parameters<Linter["verify"]>[1])).not.toThrow();
	});

	it("library({ browserPackages }) config runs without throwing", () => {
		const linter = new Linter({ configType: "flat" });
		const config = library({ browserPackages: ["packages/location-utils/src"] });
		expect(() => linter.verify("const x = 1;\n", config as Parameters<Linter["verify"]>[1])).not.toThrow();
	});

	it("library() bakes in vitest() unconditionally — matches test/setup files", () => {
		const config = library();
		const files = config.flatMap((c) => ("files" in c ? (c.files as string[]) : []));
		expect(files.some((f) => f.includes("{test,spec}"))).toBe(true);
	});

	it("library() with no browserPackages omits the browser-packages config", () => {
		const config = library();
		expect(config.some((c) => "name" in c && c.name === "@theholocron/library/browser-packages")).toBe(false);
	});

	it("library({ browserPackages }) adds a scoped node-builtins exception", () => {
		const config = library({ browserPackages: ["packages/location-utils/src", "packages/misc-utils/src"] });
		const browserPackages = config.find((c) => "name" in c && c.name === "@theholocron/library/browser-packages");
		expect(browserPackages).toBeDefined();
		expect(browserPackages?.files).toEqual(["packages/location-utils/src/**", "packages/misc-utils/src/**"]);
		expect(browserPackages?.rules?.["n/no-unsupported-features/node-builtins"]).toBe("off");
		expect(browserPackages?.rules?.["n/no-unsupported-features/es-builtins"]).toBe("off");
	});

	it("library()'s docs/src exemption actually wins in real lint output -- not clobbered by node()'s recommended-module preset", () => {
		// Regression: node()'s own recommended-module preset sets
		// n/no-extraneous-import: "error" with no `files` restriction. Composed
		// *after* base()'s docs/src exemption (library() = [...base(), ...node(), ...]),
		// it silently re-enabled the rule everywhere -- base()'s own isolated
		// test above never caught this, since it only checks the config object
		// exists, never that it wins once composed into a real bundle.
		const linter = new Linter({ configType: "flat" });
		const code = 'import { defineConfig } from "astro/config";\nexport default defineConfig({});\n';
		const results = linter.verify(code, library() as Parameters<Linter["verify"]>[1], {
			filename: "docs/src/astro.config.ts",
		});
		expect(results.some((m) => m.ruleId === "n/no-extraneous-import")).toBe(false);
	});

	it("nodeApp() has the same docs/src exemption survive node()'s composition", () => {
		const linter = new Linter({ configType: "flat" });
		const code = 'import { defineConfig } from "astro/config";\nexport default defineConfig({});\n';
		const results = linter.verify(code, nodeApp() as Parameters<Linter["verify"]>[1], {
			filename: "docs/src/astro.config.ts",
		});
		expect(results.some((m) => m.ruleId === "n/no-extraneous-import")).toBe(false);
	});

	it("has a ready-to-use default export — required for `eslint --config <path>` to load it directly", () => {
		expect(Array.isArray(libraryDefault)).toBe(true);
		expect(libraryDefault.length).toBeGreaterThan(0);
		expect(libraryDefault.some((c) => "name" in c && c.name === "@theholocron/library")).toBe(true);
	});
});
