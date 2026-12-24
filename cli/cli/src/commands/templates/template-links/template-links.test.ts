import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const ROOT = resolve(fileURLToPath(new URL("../../../../../..", import.meta.url)));
const TEMPLATES = join(ROOT, "templates");
const DOCS = join(ROOT, "docs/src/content/docs");

/** Every Markdown or MDX file under `templates/`, except the generated changelogs and installed packages. */
function markdownFiles(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		if (entry.name === "node_modules") return [];
		const path = join(dir, entry.name);
		if (entry.isDirectory()) return markdownFiles(path);
		return /\.mdx?$/.test(entry.name) && entry.name !== "CHANGELOG.md" ? [path] : [];
	});
}

const files = markdownFiles(TEMPLATES).map((path) => ({
	name: relative(ROOT, path),
	path,
	text: readFileSync(path, "utf8"),
}));

/** The target of every `](...)` link and every bare `https://` URL in a file. */
function targets(text: string): string[] {
	const links = [...text.matchAll(/\]\(([^)\s]+)\)/g)].map((match) => match[1]!);
	const urls = [...text.matchAll(/https?:\/\/[^\s)"'>`\]]+/g)].map((match) => match[0].replace(/[.,;]+$/, ""));
	return [...new Set([...links, ...urls])];
}

describe("the links in the template docs point at pages that exist", () => {
	it("scans the template docs (a new template is picked up without editing this test)", () => {
		expect(files.length).toBeGreaterThan(20);
	});

	describe.each(files)("$name", ({ path, text }) => {
		const found = targets(text);

		it("has no relative link to a file that is missing", () => {
			const missing = found
				.filter((target) => !/^(https?:|mailto:|#|\/)/.test(target))
				.map((target) => ({ target, base: resolve(dirname(path), target.split("#")[0] ?? "") }))
				.filter(
					({ base }) =>
						![
							base,
							`${base}.md`,
							`${base}.mdx`,
							join(base, "index.md"),
							join(base, "index.mdx"),
							join(base, "README.md"),
						].some((candidate) => existsSync(candidate))
				)
				// The changelog is written by the release, so a template has none until it is released.
				.filter(({ target }) => !/(^|\/)CHANGELOG\.md$/.test(target))
				.map(({ target }) => target);
			expect(missing).toEqual([]);
		});

		it("has no link into this repository at a branch that is not main, or at a path that is gone", () => {
			const bad = found
				.map((target) =>
					/^https:\/\/github\.com\/theholocron\/holocron\/(?:tree|blob)\/([^/]+)\/([^#?]+)/.exec(target)
				)
				.filter((match): match is RegExpExecArray => match !== null)
				.filter((match) => match[1] !== "main" || !existsSync(join(ROOT, match[2] ?? "")))
				.map((match) => match[0]);
			expect(bad).toEqual([]);
		});

		it("has no link to a page of the Holocron docs site that has no source page", () => {
			const bad = found
				.map((target) => /^https:\/\/docs\.theholocron\.dev\/holocron\/([^#?]*)/.exec(target))
				.filter((match): match is RegExpExecArray => match !== null)
				.map((match) => ({ url: match[0], page: (match[1] ?? "").replace(/\/$/, "") }))
				.filter(
					({ page }) =>
						page !== "" &&
						![join(DOCS, `${page}.mdx`), join(DOCS, page, "index.mdx")].some((candidate) =>
							existsSync(candidate)
						)
				)
				.map(({ url }) => url);
			expect(bad).toEqual([]);
		});
	});
});
