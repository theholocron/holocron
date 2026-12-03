import { ConfigError } from "@theholocron/kyber/config";
import { describe, expect, it } from "vitest";

import type { RepoView } from "../config/index.js";
import { validateRepoViews } from "./validate-repo-views.js";

function problem(views: Record<string, unknown>): string {
	const err = (() => {
		try {
			validateRepoViews(views as Record<string, RepoView>);
		} catch (e) {
			return e;
		}
	})();
	expect(err).toBeInstanceOf(ConfigError);
	return (err as ConfigError).message;
}

describe("validateRepoViews", () => {
	it("accepts no views and a good table", () => {
		expect(() => validateRepoViews(undefined)).not.toThrow();
		expect(() => validateRepoViews({})).not.toThrow();
		expect(() =>
			validateRepoViews({
				blocked: {
					name: "Blocked",
					filter: "is:issue is:blocked",
					icon: "alert",
					color: "red",
					visibility: "private",
				},
				bare: { name: "Bare", filter: "is:issue" },
			})
		).not.toThrow();
	});

	it("refuses a table that is not an object and an empty slug", () => {
		expect(() => validateRepoViews([] as never)).toThrow(/table of views/);
		expect(problem({ " ": { name: "A", filter: "x" } })).toMatch(/empty slug/);
	});

	it("refuses an empty name or filter", () => {
		expect(problem({ a: { name: " ", filter: "x" } })).toMatch(/`repo.views.a` needs a `name`/);
		expect(problem({ a: { name: "A", filter: "" } })).toMatch(/needs a `filter`/);
		expect(problem({ a: null })).toMatch(/must be an object/);
	});

	it("refuses two views with one name, ignoring case", () => {
		expect(problem({ a: { name: "Blocked", filter: "x" }, b: { name: "blocked", filter: "y" } })).toMatch(
			/`repo.views.b`.*duplicates `repo.views.a`/
		);
	});

	it("refuses an unknown visibility and blank optional text", () => {
		expect(problem({ a: { name: "A", filter: "x", visibility: "secret" } })).toMatch(/visibility.*"secret"/);
		expect(problem({ a: { name: "A", filter: "x", icon: "" } })).toMatch(/icon must be non-empty/);
		expect(problem({ a: { name: "A", filter: "x", description: 3 } })).toMatch(/description must be/);
	});
});
