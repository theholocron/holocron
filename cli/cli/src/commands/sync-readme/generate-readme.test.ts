import { describe, expect, it } from "vitest";

import { generateReadme } from "./generate-readme.js";
import type { RepoTemplateConfig } from "./generate-readme.type.js";

const baseConfig: RepoTemplateConfig = {
	description: "TypeScript clients for popular APIs.",
	homepage: "https://docs.theholocron.dev/clients",
	scripts: {
		build: "turbo run build",
		lint: "turbo run lint",
		test: "turbo run test",
		typecheck: "turbo run typecheck",
		release: "semantic-release",
		prepare: "husky",
	},
};

const mockPackages: RepoTemplateConfig["packages"] = {
	"github-client": {
		package: "@theholocron/github-client",
		docsUrl: "https://docs.theholocron.dev/clients/github",
		npmUrl: "https://www.npmjs.com/package/@theholocron/github-client",
	},
	"sentry-client": {
		package: "@theholocron/sentry-client",
		docsUrl: "https://docs.theholocron.dev/clients/sentry",
		npmUrl: "https://www.npmjs.com/package/@theholocron/sentry-client",
	},
};

/** The trimmed cells of line `index` of a Markdown table. */
function cellsOf(table: string, index: number): string[] {
	return (table.split("\n")[index] ?? "")
		.split("|")
		.slice(1, -1)
		.map((cell) => cell.trim());
}

/** The trimmed cells of the row whose first cell is `first`. */
function rowCells(table: string, first: string): string[] {
	const index = table.split("\n").findIndex((line) => cellsOf(line, 0)[0] === first);
	return cellsOf(table, index);
}

describe("generateReadme", () => {
	it("always returns description, development, and releases", () => {
		const sections = generateReadme(baseConfig);
		expect(sections.description).toBeDefined();
		expect(sections.development).toBeDefined();
		expect(sections.releases).toBeDefined();
	});

	it("passes description through unchanged", () => {
		const sections = generateReadme(baseConfig);
		expect(sections.description).toBe("TypeScript clients for popular APIs.");
	});

	it("omits packages when not provided", () => {
		const sections = generateReadme(baseConfig);
		expect(sections.packages).toBeUndefined();
	});

	it("omits installation when not provided", () => {
		const sections = generateReadme(baseConfig);
		expect(sections.installation).toBeUndefined();
	});

	it("includes packages when provided", () => {
		const sections = generateReadme({ ...baseConfig, packages: mockPackages });
		expect(sections.packages).toBeDefined();
	});

	it("includes installation when provided", () => {
		const sections = generateReadme({ ...baseConfig, installation: "@theholocron/cli" });
		expect(sections.installation).toBeDefined();
	});

	it("can include both packages and installation", () => {
		const sections = generateReadme({
			...baseConfig,
			packages: mockPackages,
			installation: "@theholocron/cli",
		});
		expect(sections.packages).toBeDefined();
		expect(sections.installation).toBeDefined();
	});

	describe("packages section", () => {
		it("renders a table header", () => {
			const { packages } = generateReadme({ ...baseConfig, packages: mockPackages });
			expect(cellsOf(packages ?? "", 0)).toEqual(["Package", "Docs", "npm"]);
		});

		it("renders a row for each entry", () => {
			const { packages } = generateReadme({ ...baseConfig, packages: mockPackages });
			expect(packages).toContain("`@theholocron/github-client`");
			expect(packages).toContain("`@theholocron/sentry-client`");
		});

		it("links docs and npm URLs", () => {
			const { packages } = generateReadme({ ...baseConfig, packages: mockPackages });
			expect(packages).toContain("[Docs](https://docs.theholocron.dev/clients/github)");
			expect(packages).toContain("[npm](https://www.npmjs.com/package/@theholocron/github-client)");
		});
	});

	describe("installation section", () => {
		it("renders a pnpm add command", () => {
			const { installation } = generateReadme({
				...baseConfig,
				installation: "@theholocron/cli",
			});
			expect(installation).toContain("pnpm add @theholocron/cli");
		});

		it("wraps in a fenced code block", () => {
			const { installation } = generateReadme({
				...baseConfig,
				installation: "@theholocron/cli",
			});
			expect(installation).toMatch(/^```sh\n/);
			expect(installation).toMatch(/\n```$/);
		});
	});

	describe("development section", () => {
		it("pads every column to its widest cell, the way Prettier does (#3086)", () => {
			const { development, packages } = generateReadme({ ...baseConfig, packages: mockPackages });
			for (const text of [development, packages ?? ""]) {
				const lines = text.split("\n");
				expect(new Set(lines.map((line) => [...line].length)).size).toBe(1);
				expect(lines[1]).toMatch(/^\| -+ \| -+ \| -+ \|$/);
			}
		});

		it("renders a table header", () => {
			const { development } = generateReadme(baseConfig);
			expect(cellsOf(development, 0)).toEqual(["Script", "Command", "Same as"]);
		});

		it("includes allowed scripts", () => {
			const { development } = generateReadme(baseConfig);
			expect(development).toContain("`pnpm build`");
			expect(development).toContain("`pnpm test`");
			expect(development).toContain("`pnpm lint`");
			expect(development).toContain("`pnpm typecheck`");
		});

		it("omits a task that only runs in CI, and scripts that are not tasks", () => {
			const { development } = generateReadme(baseConfig);
			expect(development).not.toContain("`pnpm release`");
			expect(development).not.toContain("`pnpm prepare`");
		});

		it("lists a suite before its leaves, the leaves before the dev scripts, and names the holocron equivalent", () => {
			const { development } = generateReadme({
				...baseConfig,
				scripts: {
					"test:watch": "vitest",
					"test:unit": "vitest run --coverage",
					test: "turbo run test",
					"lint:code": "eslint .",
					dev: "astro dev",
				},
			});
			const order = [
				"`pnpm test`",
				"`pnpm test:unit`",
				"`pnpm lint:code`",
				"`pnpm dev`",
				"`pnpm test:watch`",
			].map((s) => development.indexOf(s));
			expect(order).toEqual([...order].sort((a, b) => a - b));
			expect(order).not.toContain(-1);
			expect(rowCells(development, "`pnpm test:unit`")).toEqual([
				"`pnpm test:unit`",
				"`vitest run --coverage`",
				"`holocron run test unit`",
			]);
			expect(rowCells(development, "`pnpm test`")).toEqual([
				"`pnpm test`",
				"`turbo run test`",
				"`holocron run test`",
			]);
			expect(rowCells(development, "`pnpm dev`")).toEqual(["`pnpm dev`", "`astro dev`", "—"]);
		});

		it("prints `pnpm run` for a script pnpm has a command of its own for", () => {
			const { development } = generateReadme({
				...baseConfig,
				scripts: { deploy: "wrangler deploy", "deploy:preview": "wrangler versions upload" },
			});
			expect(rowCells(development, "`pnpm run deploy`")).toEqual([
				"`pnpm run deploy`",
				"`wrangler deploy`",
				"`holocron run deploy`",
			]);
			expect(rowCells(development, "`pnpm deploy:preview`")).toEqual([
				"`pnpm deploy:preview`",
				"`wrangler versions upload`",
				"`holocron run deploy-preview`",
			]);
		});

		it("renders scripts in canonical order regardless of input order", () => {
			const config: RepoTemplateConfig = {
				...baseConfig,
				scripts: { typecheck: "tsc", build: "turbo run build", audit: "knip" },
			};
			const { development } = generateReadme(config);
			const buildPos = development.indexOf("pnpm build");
			const typecheckPos = development.indexOf("pnpm typecheck");
			const auditPos = development.indexOf("pnpm run audit");
			// The registry's order: `typecheck` is a verification, `build` a delivery.
			expect(typecheckPos).toBeLessThan(buildPos);
			expect(buildPos).toBeLessThan(auditPos);
		});

		it("includes the raw command value", () => {
			const { development } = generateReadme(baseConfig);
			expect(development).toContain("`turbo run build`");
		});
	});

	describe("releases section", () => {
		it("links to semantic-release", () => {
			const { releases } = generateReadme(baseConfig);
			expect(releases).toContain("semantic-release");
		});

		it("uses the homepage to construct the releases URL", () => {
			const { releases } = generateReadme(baseConfig);
			expect(releases).toContain("https://docs.theholocron.dev/clients/releases");
		});

		it("strips a trailing slash from homepage before appending /releases", () => {
			const { releases } = generateReadme({
				...baseConfig,
				homepage: "https://docs.theholocron.dev/clients/",
			});
			expect(releases).toContain("https://docs.theholocron.dev/clients/releases");
			expect(releases).not.toContain("clients//releases");
		});

		it("links to CHANGELOG.md", () => {
			const { releases } = generateReadme(baseConfig);
			expect(releases).toContain("[CHANGELOG.md](./CHANGELOG.md)");
		});
	});
});
