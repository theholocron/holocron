import { describe, expect, it } from "vitest";

import { ROADMAP_TEMPLATE } from "../roadmap/index.js";
import { SPRINT_TEMPLATE } from "../sprint/index.js";
import { BOARD_ISSUE_VIEWS } from "./board-issue-views.js";

describe("BOARD_ISSUE_VIEWS", () => {
	it("sets no default and clashes with no view name in either template", () => {
		expect(BOARD_ISSUE_VIEWS.some((v) => v.default)).toBe(false);
		for (const template of [ROADMAP_TEMPLATE, SPRINT_TEMPLATE]) {
			const names = template.views.map((v) => v.name.toLowerCase());
			expect(new Set(names).size).toBe(names.length);
		}
	});

	it("comes after the template's own views, which keep their order", () => {
		expect(ROADMAP_TEMPLATE.views.map((v) => v.name).slice(0, 3)).toEqual(["Active", "Backlog", "Done"]);
		expect(SPRINT_TEMPLATE.views.map((v) => v.name).slice(0, 2)).toEqual(["Active", "Done"]);
		for (const template of [ROADMAP_TEMPLATE, SPRINT_TEMPLATE]) {
			expect(template.views.slice(-BOARD_ISSUE_VIEWS.length)).toEqual(BOARD_ISSUE_VIEWS);
		}
	});

	it("names only statuses both templates have", () => {
		for (const name of ["Blocked", "Todo", "In Progress"]) {
			expect(ROADMAP_TEMPLATE.statuses.map((s) => s.name)).toContain(name);
			expect(SPRINT_TEMPLATE.statuses.map((s) => s.name)).toContain(name);
		}
	});
});
