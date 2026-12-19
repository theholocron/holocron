import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { LoadedConfig } from "../../config/index.js";
import { prettierConfigRow } from "../doctor-repo/prettier-config-row/index.js";
import { generatePrettierFiles } from "../repo-files/generate-prettier-files.js";
import { catalogReference, detectPrettierConfig, ensurePrettierConfig } from "./index.js";

let root: string;
beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), "prettier-config-"));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const pkg = (extra: object = {}) => JSON.stringify({ name: "demo", ...extra }, null, "\t") + "\n";
const input = () => ({ loaded: {} as LoadedConfig, repoRoot: root });

describe("catalogReference", () => {
	const yaml = `catalog:\n  "a": ^1\ncatalogs:\n  configs:\n    "@theholocron/prettier-config": ^9\n  holocron:\n    "@theholocron/prettier-config": ^9\n`;
	it("prefers the holocron catalog, then another named one, then the default", () => {
		expect(catalogReference(yaml, "@theholocron/prettier-config")).toBe("catalog:holocron");
		expect(catalogReference(yaml.replace(/ {2}holocron:\n.*\n/, ""), "@theholocron/prettier-config")).toBe(
			"catalog:configs"
		);
		expect(
			catalogReference('catalog:\n  "@theholocron/prettier-config": ^9\n', "@theholocron/prettier-config")
		).toBe("catalog:");
	});
	it("reads unquoted entries, ignoring comments and other sections", () => {
		const text =
			"# c\n\nname: x\ncatalogs:\n  # note\n  configs:\n    pkg-a: ^1\n  other:\n    pkg-b: ^1\noverrides:\n  pkg-a: ^2\n";
		expect(catalogReference(text, "pkg-a")).toBe("catalog:configs");
		expect(catalogReference(text, "pkg-b")).toBe("catalog:other");
		expect(catalogReference("catalog:\n  pkg-a: ^1\ncatalogs:\n  x:\n    pkg-a: ^1\n", "pkg-a")).toBe("catalog:x");
	});
	it("is undefined when no catalog lists it", () => {
		expect(catalogReference(yaml, "nope")).toBeUndefined();
	});
});

describe("ensurePrettierConfig", () => {
	it("writes the key and the dependency from the catalog", () => {
		const result = ensurePrettierConfig(pkg(), 'catalogs:\n  holocron:\n    "@theholocron/prettier-config": ^9\n');
		const out = JSON.parse(result.content) as { prettier: string; devDependencies: Record<string, string> };
		expect(result.changed).toBe(true);
		expect(out.prettier).toBe("@theholocron/prettier-config");
		expect(out.devDependencies["@theholocron/prettier-config"]).toBe("catalog:holocron");
	});

	it("falls back to a range when no catalog lists the package", () => {
		const out = JSON.parse(ensurePrettierConfig(pkg(), "").content) as { devDependencies: Record<string, string> };
		expect(out.devDependencies["@theholocron/prettier-config"]).toBe("^9.0.0");
	});

	it("keeps an existing devDependencies entry", () => {
		const text = pkg({ devDependencies: { "@theholocron/prettier-config": "^1.0.0" } });
		const out = JSON.parse(ensurePrettierConfig(text, "").content) as { devDependencies: Record<string, string> };
		expect(out.devDependencies["@theholocron/prettier-config"]).toBe("^1.0.0");
	});

	it("keeps an existing key", () => {
		const text = pkg({ prettier: { semi: false } });
		expect(ensurePrettierConfig(text, "")).toEqual({ content: text, changed: false });
	});
});

describe("detectPrettierConfig", () => {
	it("finds none", async () => {
		expect(await detectPrettierConfig(root, pkg())).toEqual({ found: false });
	});
	it("reads the package key, string and object", async () => {
		expect(await detectPrettierConfig(root, pkg({ prettier: "@theholocron/prettier-config" }))).toMatchObject({
			found: true,
			extendsHolocron: true,
		});
		expect(await detectPrettierConfig(root, pkg({ prettier: { semi: false } }))).toMatchObject({
			found: true,
			extendsHolocron: false,
		});
	});
	it("treats an unreadable package.json as having no key, and reads the file itself when not given", async () => {
		expect(await detectPrettierConfig(root, "{ not json")).toEqual({ found: false });
		expect(await detectPrettierConfig(root)).toEqual({ found: false });
		writeFileSync(join(root, "package.json"), pkg({ prettier: "@theholocron/prettier-config/strict" }));
		expect(await detectPrettierConfig(root)).toMatchObject({ extendsHolocron: true });
	});
	it("reads a file that imports the package, and one that does not", async () => {
		writeFileSync(
			join(root, "prettier.config.ts"),
			'import c from "@theholocron/prettier-config";\nexport default { ...c };\n'
		);
		expect(await detectPrettierConfig(root, pkg())).toMatchObject({
			source: "prettier.config.ts",
			extendsHolocron: true,
		});
		rmSync(join(root, "prettier.config.ts"));
		writeFileSync(join(root, ".prettierrc"), '{ "semi": false }');
		expect(await detectPrettierConfig(root, pkg())).toMatchObject({
			source: ".prettierrc",
			extendsHolocron: false,
		});
	});
});

describe("generatePrettierFiles", () => {
	it("writes the key when there is no Prettier config at all", async () => {
		writeFileSync(join(root, "package.json"), pkg());
		const [entry] = await generatePrettierFiles(input());
		expect(entry).toMatchObject({ kind: "file", path: "package.json" });
		expect(entry?.kind === "file" && JSON.parse(entry.content)).toMatchObject({
			prettier: "@theholocron/prettier-config",
		});
	});

	it("writes no key when a config exists, even one that differs", async () => {
		writeFileSync(join(root, "package.json"), pkg());
		writeFileSync(join(root, ".prettierrc.json"), '{ "singleQuote": true }');
		const [entry] = await generatePrettierFiles(input());
		expect(entry?.kind).toBe("skip");
		expect(readFileSync(join(root, "package.json"), "utf8")).toBe(pkg());
	});

	it("keeps an existing key", async () => {
		writeFileSync(join(root, "package.json"), pkg({ prettier: { semi: false } }));
		expect((await generatePrettierFiles(input()))[0]?.kind).toBe("skip");
	});

	it("builds on the package.json text it is given", async () => {
		const [entry] = await generatePrettierFiles(input(), pkg({ name: "other" }));
		expect(entry?.kind === "file" && entry.content).toContain('"other"');
	});

	it("has no entry with no package.json", async () => {
		mkdirSync(join(root, "x"));
		expect(await generatePrettierFiles(input())).toEqual([]);
	});
});

describe("prettierConfigRow", () => {
	it("passes a config that extends the shared one", async () => {
		writeFileSync(join(root, "package.json"), pkg({ prettier: "@theholocron/prettier-config" }));
		const row = await prettierConfigRow(root, undefined);
		expect(row?.status).toBe("ok");
		expect(row?.detail).not.toMatch(/^warning/);
	});

	it("passes an override that extends it and shows the reason", async () => {
		writeFileSync(join(root, "package.json"), pkg());
		writeFileSync(join(root, "prettier.config.ts"), 'import c from "@theholocron/prettier-config";');
		expect((await prettierConfigRow(root, { reason: "wide tables" }))?.detail).toContain("wide tables");
	});

	it("warns about a config that differs, without failing", async () => {
		writeFileSync(join(root, "package.json"), pkg({ prettier: { semi: false } }));
		const row = await prettierConfigRow(root, undefined);
		expect(row?.status).toBe("ok");
		expect(row?.detail).toMatch(/^warning: package\.json#prettier does not use/);
	});

	it("shows the reason for a differing config instead of a warning", async () => {
		writeFileSync(join(root, "package.json"), pkg());
		writeFileSync(join(root, ".prettierrc"), "{}");
		const row = await prettierConfigRow(root, { reason: "legacy code style" });
		expect(row?.detail).toContain("reason: legacy code style");
		expect(row?.detail).not.toMatch(/^warning/);
	});

	it("has no row without a package.json", async () => {
		expect(await prettierConfigRow(root, undefined)).toBeUndefined();
	});

	it("warns when there is no config", async () => {
		writeFileSync(join(root, "package.json"), pkg());
		expect((await prettierConfigRow(root, undefined))?.detail).toMatch(/^warning: no Prettier config/);
	});
});
