import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..", "..");

function packageManagerOf(file: string): string | undefined {
	const manifest = JSON.parse(readFileSync(file, "utf8")) as { packageManager?: string };
	return manifest.packageManager;
}

describe("the pnpm pin of the templates", () => {
	const rootPin = packageManagerOf(join(repoRoot, "package.json"));
	const templatesDir = join(repoRoot, "templates");
	const withManifest = readdirSync(templatesDir).filter((name) =>
		existsSync(join(templatesDir, name, "package.json"))
	);

	it("is set in this repo's own package.json", () => {
		expect(rootPin).toMatch(/^pnpm@\d+\.\d+\.\d+/);
	});

	it("finds the templates that carry a package.json", () => {
		expect(withManifest.length).toBeGreaterThan(0);
	});

	it.each(withManifest)("matches this repo's pin in templates/%s", (name) => {
		expect(packageManagerOf(join(templatesDir, name, "package.json"))).toBe(rootPin);
	});
});
