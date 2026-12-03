import { describe, expect, it } from "vitest";

import type { MatrixColumn, MatrixPlace } from "./doctor-secrets.type.js";
import { buildMatrix } from "./matrix-build.js";
import { explainName } from "./matrix-explain.js";
import { fullHeading, shortHeadings } from "./matrix-headings.js";
import { MATRIX_LEGEND, renderMatrix } from "./matrix-render.js";
import { trimBlock } from "./matrix-trim.js";

const col = (id: string, group: string, label: string): MatrixColumn => ({ id, group, label, env: "ci" });
const place = (column: MatrixColumn, p: Partial<MatrixPlace> = {}): MatrixPlace => ({
	column,
	kind: "secret",
	needed: [],
	...p,
});

/** The shape of this repo's Secrets block: nine candidate places (one never used) and about sixty names. */
const columns = {
	local: col("vault:local", "1Password", "local"),
	dev: col("vault:dev", "1Password", "dev"),
	ci: col("vault:ci", "1Password", "ci"),
	prod: col("vault:prod", "1Password", "prod"),
	preview: col("vault:preview", "1Password", "preview"),
	repo: col("github:repo", "GitHub", "repo"),
	org: col("github:organization:acme", "GitHub", "org"),
	production: col("github:environment:sentinel-production", "GitHub", "env sentinel-production"),
	previewEnv: col("github:environment:sentinel-preview", "GitHub", "env sentinel-preview"),
};
const names = Array.from({ length: 54 }, (_, i) => `HOLOCRON_SECRET_${String(i).padStart(2, "0")}`);
const longest = "HOLOCRON_SENTINEL_GITHUB_APP_PRIVATE_KEY_"; // 41 characters
const manual = Array.from({ length: 6 }, (_, i) => `SET_BY_HAND_${i}`);
const repoShape = () =>
	buildMatrix(
		[
			place(columns.local),
			place(columns.dev, { needed: [...names, longest], present: [...names, longest] }),
			place(columns.ci, { needed: names.slice(0, 40), present: names.slice(0, 30) }),
			place(columns.prod, { needed: names.slice(0, 10), present: names.slice(0, 10) }),
			place(columns.preview, { needed: names.slice(0, 5), present: names.slice(0, 5) }),
			place(columns.repo, { needed: names.slice(0, 20), present: [...names.slice(0, 20), ...manual] }),
			place(columns.org, { needed: [], present: names.slice(20, 22) }),
			place(columns.production, { needed: names.slice(0, 8), present: names.slice(0, 8) }),
			place(columns.previewEnv, { needed: names.slice(0, 8), present: names.slice(0, 8) }),
		],
		manual
	);

describe("trimBlock", () => {
	it("leaves out a column and a row that are n/a in every place and says which", () => {
		const matrix = repoShape();
		const trimmed = trimBlock(matrix.secrets, matrix.columns.secret);
		expect(matrix.secrets).toHaveLength(61);
		expect(trimmed.rows).toHaveLength(55);
		expect(trimmed.leftOutNames).toBe(6);
		expect(trimmed.leftOutColumns).toEqual([columns.local]);
		expect(trimmed.columns).toHaveLength(8);
	});

	it("leaves everything in when no cell is n/a throughout", () => {
		const matrix = buildMatrix([place(columns.ci, { needed: ["A"], present: ["A"] })]);
		const trimmed = trimBlock(matrix.secrets, matrix.columns.secret);
		expect(trimmed).toMatchObject({ leftOutNames: 0, leftOutColumns: [] });
		expect(trimmed.rows).toHaveLength(1);
	});
});

describe("headings", () => {
	it("gives the full heading as group and label", () => {
		expect(fullHeading(columns.production)).toBe("GitHub env sentinel-production");
	});

	it("shortens 1Password and GitHub and names an environment alone, with a legend line for each", () => {
		const short = shortHeadings(Object.values(columns));
		expect(short?.headings).toEqual([
			"1P local",
			"1P dev",
			"1P ci",
			"1P prod",
			"1P preview",
			"GH repo",
			"GH org",
			"sentinel-production",
			"sentinel-preview",
		]);
		expect(short?.legend).toEqual([
			"1P  1Password",
			"GH  GitHub",
			"sentinel-production  GitHub environment sentinel-production",
			"sentinel-preview  GitHub environment sentinel-preview",
		]);
	});

	it("keeps another group's full heading and defines nothing for it", () => {
		const short = shortHeadings([col("deploy:prod", "Deploy", "prod")]);
		expect(short).toEqual({ headings: ["Deploy prod"], legend: [] });
	});

	it("gives none when two short headings would be the same", () => {
		const twin = col("other", "GitHub", "env sentinel-preview");
		expect(shortHeadings([columns.previewEnv, twin])).toBeUndefined();
	});
});

describe("renderMatrix layout", () => {
	const header = (lines: string[]) => lines.find((l) => l.startsWith("name")) ?? "";

	it("prints this repo's Secrets block as a table of at most 140 characters, with short headings and a legend", () => {
		const lines = renderMatrix(repoShape(), 140, "secrets");
		const table = lines.slice(lines.indexOf("Secrets") + 1, lines.indexOf("") - 1);
		expect(header(lines)).toMatch(
			/^name\s+1P dev\s+1P ci\s+1P prod\s+1P preview\s+GH repo\s+GH org\s+sentinel-production\s+sentinel-preview$/
		);
		expect(header(lines)).not.toContain("1P local");
		expect(Math.max(...table.map((l) => l.length))).toBeLessThanOrEqual(140);
		expect(lines).toContain(
			"  (left out, n/a everywhere: 6 names and 1 place (1Password local); --name <name> says how each place stands)"
		);
		expect(lines).toContain("Headings");
		expect(lines).toContain("  1P  1Password");
		expect(lines).toContain("  sentinel-production  GitHub environment sentinel-production");
		expect(lines.some((l) => l.startsWith("  1Password dev:"))).toBe(false);
		expect(lines.slice(lines.indexOf("Legend") + 1, lines.indexOf("Headings") - 1)).toEqual(
			MATRIX_LEGEND.map((l) => `  ${l}`)
		);
	});

	it("pins the width of the repo-shaped table at 135 characters", () => {
		const lines = renderMatrix(repoShape(), 140, "secrets");
		const widths = lines.filter((l) => l.startsWith("name") || l.startsWith("HOLOCRON_")).map((l) => l.length);
		expect(Math.max(...widths)).toBe(135);
	});

	it("keeps the full headings and no heading legend when the table fits with them", () => {
		const lines = renderMatrix(repoShape(), 200, "secrets");
		expect(header(lines)).toContain("GitHub env sentinel-production");
		expect(lines).not.toContain("Headings");
	});

	it("turns the block on its side, with full headings, when even the short table is too wide", () => {
		const lines = renderMatrix(repoShape(), 60, "secrets");
		expect(lines).toContain("  GitHub env sentinel-production: ok");
		expect(lines).not.toContain("  1Password local: n/a");
		expect(lines).not.toContain("Headings");
		expect(lines.some((l) => l.startsWith("  (left out"))).toBe(true);
	});

	it("falls back to the full table when two short headings would collide", () => {
		const twin = col("github:environment:other", "GitHub", "env sentinel-preview");
		const matrix = buildMatrix([
			place(columns.previewEnv, { needed: ["A"], present: ["A"] }),
			place(twin, { needed: ["A"], present: ["A"] }),
		]);
		const lines = renderMatrix(matrix, 30, "secrets");
		expect(lines).toContain("A");
		expect(lines).not.toContain("Headings");
	});

	it("leaves out variables that are n/a everywhere the same way", () => {
		const variable = (c: MatrixColumn, p: Partial<MatrixPlace>) => place(c, { kind: "variable", ...p });
		const matrix = buildMatrix(
			[
				variable(columns.ci, { needed: ["V1"], present: ["V1"] }),
				variable(columns.repo, { needed: ["V1"], present: ["V1", "HAND"] }),
				variable(columns.org, {}),
				variable(columns.dev, {}),
			],
			["HAND"]
		);
		const lines = renderMatrix(matrix, 100, "variables");
		expect(header(lines)).toBe("name  1Password ci  GitHub repo");
		expect(lines).not.toContain("HAND  n/a");
		expect(lines).toContain(
			"  (left out, n/a everywhere: 1 name and 2 places (1Password dev, GitHub org); --name <name> says how each place stands)"
		);
	});

	it("says only the place left out when every name is used", () => {
		const matrix = buildMatrix([place(columns.ci, { needed: ["A"], present: ["A"] }), place(columns.local)]);
		expect(renderMatrix(matrix, 100, "secrets")).toContain(
			"  (left out, n/a everywhere: 1 place (1Password local); --name <name> says how each place stands)"
		);
	});

	it("says only the names left out when every place is used", () => {
		const matrix = buildMatrix(
			[
				place(columns.ci, { needed: ["A"], present: ["A", "HAND"] }),
				place(columns.repo, { needed: ["A"], present: ["A"] }),
			],
			["HAND"]
		);
		expect(renderMatrix(matrix, 100, "secrets")).toContain(
			"  (left out, n/a everywhere: 1 name; --name <name> says how each place stands)"
		);
	});

	it("says what was left out when nothing is left to show", () => {
		const matrix = buildMatrix([place(columns.ci, { present: ["HAND"] })], ["HAND"]);
		expect(renderMatrix(matrix, 100, "secrets").slice(0, 2)).toEqual([
			"Secrets",
			"  (left out, n/a everywhere: 1 name and 1 place (1Password ci); --name <name> says how each place stands)",
		]);
	});
});

describe("--name for a name the table leaves out", () => {
	it("still answers, saying it is set by hand and needed nowhere", () => {
		const lines = explainName(repoShape(), "SET_BY_HAND_0", manual);
		expect(lines).toEqual(["GitHub repo (secrets): n/a, set by hand on purpose (doctor.manualSecrets)"]);
	});

	it("says no place needs a name that is not known", () => {
		expect(explainName(repoShape(), "NOT_A_NAME", manual)).toEqual([
			"NOT_A_NAME: no place the config declares or reads holds or needs this name",
		]);
	});
});
