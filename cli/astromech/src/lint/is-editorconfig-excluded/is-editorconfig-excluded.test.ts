import { describe, expect, it } from "vitest";

import { isEditorConfigExcluded } from "./is-editorconfig-excluded.js";

describe("isEditorConfigExcluded (holocron#927)", () => {
	it("excludes markdown, LICENSE files and public/, at any depth where the pattern allows", () => {
		expect(isEditorConfigExcluded("README.md")).toBe(true);
		expect(isEditorConfigExcluded("packages/github-client/README.md")).toBe(true);
		expect(isEditorConfigExcluded("docs/page.mdx")).toBe(true);
		expect(isEditorConfigExcluded("LICENSE")).toBe(true);
		expect(isEditorConfigExcluded("packages/cli/LICENSE")).toBe(true);
		expect(isEditorConfigExcluded("public/logo.svg")).toBe(true);
	});

	it("excludes binary images, which a text fix would corrupt (holocron#2412)", () => {
		expect(isEditorConfigExcluded(".holocron/media/emoji/git_merge.png")).toBe(true);
		expect(isEditorConfigExcluded("a/b.JPG".toLowerCase())).toBe(true);
		expect(isEditorConfigExcluded("a/b.webp")).toBe(true);
		expect(isEditorConfigExcluded("a/png.ts")).toBe(false);
	});

	it("excludes generated Vitest snapshots, which Vitest writes with spaces (holocron#3422)", () => {
		expect(isEditorConfigExcluded("src/__snapshots__/page.test.tsx.snap")).toBe(true);
		expect(isEditorConfigExcluded("button.snap")).toBe(true);
		expect(isEditorConfigExcluded("src/snap.ts")).toBe(false);
		expect(isEditorConfigExcluded("src/a.snapshot.ts")).toBe(false);
	});

	it("keeps checking everything else", () => {
		expect(isEditorConfigExcluded("src/index.ts")).toBe(false);
		expect(isEditorConfigExcluded("docs/public/x.ts")).toBe(false);
		expect(isEditorConfigExcluded("LICENSE.ts")).toBe(false);
	});
});
