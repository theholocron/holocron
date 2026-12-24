import { describe, expect, it } from "vitest";

import {
	applyScreenshotBlock,
	renderScreenshotBlock,
	SCREENSHOT_BLOCK_END,
	SCREENSHOT_BLOCK_START,
} from "./screenshot-block.js";
import type { ScreenshotRow } from "./screenshot-block.type.js";

const rows: ScreenshotRow[] = [
	{
		app: "web",
		path: "/favorites",
		file: "apps/web/src/features/lists/favorites-view.screenshot.png",
		change: "changed",
	},
	{ app: "web", path: "/login", file: "apps/web/app/login/login page.screenshot.png", change: "new" },
	{ app: "web", path: "/", file: "apps/web/app/home.screenshot.png", change: "unchanged" },
];
const base = { repo: "rando-id/rando.id", baseSha: "base123", headSha: "head456" };

describe("renderScreenshotBlock", () => {
	it("counts the pages and tables the changed ones with only the after picture", () => {
		const lines = renderScreenshotBlock({ ...base, rows });
		expect(lines[0]).toBe("## Screenshots (2 changed, 1 unchanged)");
		expect(lines.slice(1, 3)).toEqual(["| Page | Screenshot |", "| --- | --- |"]);
		expect(lines).toHaveLength(5);
		expect(lines[3]).toContain(
			"https://github.com/rando-id/rando.id/blob/head456/apps/web/src/features/lists/favorites-view.screenshot.png?raw=true"
		);
		expect(lines.join("\n")).not.toContain("base123");
		expect(lines.join("\n")).not.toContain("home.screenshot");
	});

	it("adds the before column, with the base commit's file for a changed page and `new` for a new one", () => {
		const lines = renderScreenshotBlock({ ...base, rows, showBefore: true });
		expect(lines[1]).toBe("| Page | Before | After |");
		expect(lines[3]).toContain("/blob/base123/apps/web/src/features/lists/favorites-view.screenshot.png");
		expect(lines[3]).toContain("/blob/head456/apps/web/src/features/lists/favorites-view.screenshot.png");
		expect(lines[4]).toContain("| _new_ |");
	});

	it("encodes a file name so it cannot break out of the image tag", () => {
		const lines = renderScreenshotBlock({ ...base, rows });
		expect(lines[4]).toContain("login%20page.screenshot.png");
		expect(lines[4]).not.toMatch(/src="[^"]*"[^>]*"[^>]*src/);
	});

	it("says so when nothing changed, and omits the table", () => {
		expect(renderScreenshotBlock({ ...base, rows: [rows[2]!] })).toEqual([
			"## Screenshots (none changed, 1 unchanged)",
		]);
	});

	it("leaves the unchanged count out of the heading when every page changed", () => {
		expect(renderScreenshotBlock({ ...base, rows: [rows[0]!] })[0]).toBe("## Screenshots (1 changed)");
	});

	it("never makes a blank line, which the managed block cannot hold", () => {
		for (const showBefore of [false, true]) {
			expect(renderScreenshotBlock({ ...base, rows, showBefore }).every((l) => l.trim() !== "")).toBe(true);
		}
	});
});

describe("applyScreenshotBlock", () => {
	const lines = ["## Screenshots (1 changed)", "| Page | Screenshot |", "| --- | --- |", "| a | b |"];

	it("adds the block after what a person wrote and leaves that text alone", () => {
		const out = applyScreenshotBlock("Why this change.\n\nCloses #12\n", lines);
		expect(out.startsWith("Why this change.\n\nCloses #12\n\n")).toBe(true);
		expect(out).toContain(`${SCREENSHOT_BLOCK_START}\n## Screenshots (1 changed)`);
		expect(out.trimEnd().endsWith(SCREENSHOT_BLOCK_END)).toBe(true);
	});

	it("replaces its own block in place on a second run, and a third changes nothing", () => {
		const first = applyScreenshotBlock("Intro\n", lines);
		const second = applyScreenshotBlock(first, ["## Screenshots (none changed, 1 unchanged)"]);
		expect(second.match(/holocron:screenshots/g)).toHaveLength(2);
		expect(second).toContain("none changed");
		expect(second).not.toContain("| a | b |");
		expect(applyScreenshotBlock(second, ["## Screenshots (none changed, 1 unchanged)"])).toBe(second);
	});

	it("keeps the text written after the block", () => {
		const body = `Intro\n\n${SCREENSHOT_BLOCK_START}\nold\n${SCREENSHOT_BLOCK_END}\n\nCloses #1\n`;
		const out = applyScreenshotBlock(body, ["new"]);
		expect(out).toBe(`Intro\n\n${SCREENSHOT_BLOCK_START}\nnew\n${SCREENSHOT_BLOCK_END}\n\nCloses #1\n`);
	});
});
