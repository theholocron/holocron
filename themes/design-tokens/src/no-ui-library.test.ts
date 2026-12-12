import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

// The colour schemes and scales are plain data, so a UI library can be swapped by rewriting one adapter.
const UI_LIBRARIES = [/^@tamagui\//, /^tamagui$/, /^react($|\/)/, /^react-dom($|\/)/, /^react-native/, /^@tabler\//];

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function sourceFiles(directory: string): string[] {
	return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
		const path = join(directory, entry.name);
		if (entry.isDirectory()) return sourceFiles(path);
		return /\.tsx?$/.test(entry.name) && !entry.name.includes(".test.") ? [path] : [];
	});
}

describe("the design tokens package", () => {
	it("depends on no UI library in package.json", () => {
		const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as Record<
			string,
			Record<string, string> | undefined
		>;
		const names = ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"].flatMap((field) =>
			Object.keys(manifest[field] ?? {})
		);

		expect(names.filter((name) => UI_LIBRARIES.some((library) => library.test(name)))).toEqual([]);
	});

	it("imports no UI library in its source", () => {
		const imported = sourceFiles(join(root, "src")).flatMap((file) =>
			[...readFileSync(file, "utf8").matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)].map(
				(match) => match[1] ?? ""
			)
		);

		expect(imported.filter((specifier) => UI_LIBRARIES.some((library) => library.test(specifier)))).toEqual([]);
	});
});
