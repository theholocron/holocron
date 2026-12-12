import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { writeDemoSource } from "./fixtures/demo-font.ts";
import { generate, generateDemo } from "./generate.ts";

const COMMITTED = join(import.meta.dirname, "..", "src", "fixtures");

let root: string;
let source: string;
let out: string;

beforeEach(async () => {
	root = await mkdtemp(join(tmpdir(), "icons-"));
	source = join(root, "source");
	out = join(root, "out");
	await writeDemoSource(source);
});

afterEach(async () => {
	await rm(root, { force: true, recursive: true });
});

describe("generate", () => {
	it("writes each set's files and reports what it found", async () => {
		const reports = await generate({ out, source });

		expect(reports).toEqual([{ aliases: 1, icons: 4, id: "demo", unitsPerEm: 1024, unmatched: ["ghost"] }]);
		expect((await readdir(join(out, "demo"))).sort()).toEqual([
			"demo.svg",
			"icons.ts",
			"index.ts",
			"names.ts",
			"sprite.ts",
		]);
	});

	it("rewrites a set from scratch", async () => {
		await mkdir(join(out, "demo"), { recursive: true });
		await writeFile(join(out, "demo", "stale.ts"), "");
		await generate({ out, source });

		expect(await readdir(join(out, "demo"))).not.toContain("stale.ts");
	});

	it("writes only the sets asked for", async () => {
		await expect(generate({ only: ["other"], out, source })).rejects.toThrow(/No Symbolset sets/);
		expect(await generate({ only: ["demo"], out, source })).toHaveLength(1);
	});

	it("throws when the folder holds no set", async () => {
		await expect(generate({ out, source: root })).rejects.toThrow(/No Symbolset sets/);
	});

	it("throws when a set lacks its font", async () => {
		const broken = join(root, "broken");

		await mkdir(join(broken, "ss-broken", "webfonts"), { recursive: true });
		await expect(generate({ out, source: broken })).rejects.toThrow();
	});
});

describe("generateDemo", () => {
	it("generates the synthetic demo set", async () => {
		const reports = await generateDemo(out);

		expect(reports.map((report) => report.id)).toEqual(["demo"]);
	});

	it("keeps the committed demo set (src/fixtures) in step with the generator", async () => {
		await generateDemo(out);

		for (const file of await readdir(join(out, "demo"))) {
			expect(await readFile(join(COMMITTED, "demo", file), "utf8"), `${file}: run pnpm generate:fixture`).toBe(
				await readFile(join(out, "demo", file), "utf8")
			);
		}
	});
});
