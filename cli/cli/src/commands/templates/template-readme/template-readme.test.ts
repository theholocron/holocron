import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const TEMPLATES = resolve(fileURLToPath(new URL("../../../../../../templates", import.meta.url)));
const OPEN = "<!-- holocron:template-only -->";
const CLOSE = "<!-- /holocron:template-only -->";
/** The same pattern `new repo` strips the block with (`cli/cli/src/commands/new/new.ts`). */
const STRIP = /\n?<!-- holocron:template-only -->[\s\S]*?<!-- \/holocron:template-only -->\n?/g;

const types = readdirSync(TEMPLATES, { withFileTypes: true })
	.filter((entry) => entry.isDirectory() && existsSync(join(TEMPLATES, entry.name, "README.md")))
	.map((entry) => entry.name)
	.sort();

describe("the template READMEs walk a new user through the setup", () => {
	it("covers every template folder (a new type is picked up without editing this test)", () => {
		expect(types.length).toBeGreaterThanOrEqual(6);
	});

	describe.each(types)("templates/%s/README.md", (type) => {
		const readme = readFileSync(join(TEMPLATES, type, "README.md"), "utf8");
		const hasPackage = existsSync(join(TEMPLATES, type, "package.json"));
		const block = readme.slice(readme.indexOf(OPEN), readme.indexOf(CLOSE) + CLOSE.length);

		it("has one template-only block, right after the description", () => {
			expect(readme.split(OPEN)).toHaveLength(2);
			expect(readme.split(CLOSE)).toHaveLength(2);
			expect(readme.indexOf("<!-- /holocron:description -->")).toBeLessThan(readme.indexOf(OPEN));
			expect(readme.indexOf(OPEN)).toBeLessThan(readme.indexOf(CLOSE));
			expect(readme.slice(readme.indexOf("<!-- /holocron:description -->")).split("\n\n")[1]).toBe(OPEN);
		});

		it("gives the exact one-command path for its own type", () => {
			expect(block).toContain("## Use this template");
			expect(block).toContain(`pnpm dlx @theholocron/cli new repo ${type} my-repo`);
			expect(block).toContain("--no-open-source");
			expect(block).toContain("gh auth login");
			expect(block).toContain("https://docs.theholocron.dev/holocron/tokens/");
			expect(block).toContain(`${type}-template`);
		});

		it("gives the by-hand path, with an install step only when the template has a package.json", () => {
			expect(block).toContain('### Already used the "Use this template" button?');
			expect(block).toContain(`git grep -n -e "${type}-template"`);
			expect(block).toContain(`git commit -s -m "chore: bootstrap from ${type}-template"`);
			expect(block).toContain("Delete this section");
			const steps = hasPackage
				? { generate: "pnpm install\n   pnpm exec holocron sync", setup: "pnpm exec holocron setup" }
				: { generate: "pnpm dlx @theholocron/cli sync", setup: "pnpm dlx @theholocron/cli setup" };
			expect(block).toContain(steps.generate);
			expect(block).toContain(steps.setup);
			expect(block.includes("pnpm install")).toBe(hasPackage);
		});

		it('has no "Getting Started" heading (the org README rule), and no v4 command', () => {
			expect(readme).not.toMatch(/^#+ Getting Started/m);
			expect(readme).not.toContain(`new ${type} my-`);
		});

		it("leaves nothing of the section in the repository `new repo` creates", () => {
			const stripped = readme.replace(STRIP, "");
			expect(stripped).not.toContain("Use this template");
			expect(stripped).not.toContain("holocron:template-only");
		});
	});
});
