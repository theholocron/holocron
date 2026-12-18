import { describe, expect, it } from "vitest";

import type { RepoDependabot } from "../config/index.js";
import { validateRepoDependabot } from "./validate-repo-dependabot.js";

const bad = (value: unknown) => () => validateRepoDependabot(value as RepoDependabot);

describe("validateRepoDependabot", () => {
	it("accepts nothing, an empty object, an empty list and entries with or without versions", () => {
		expect(() => validateRepoDependabot(undefined)).not.toThrow();
		expect(() => validateRepoDependabot({})).not.toThrow();
		expect(() => validateRepoDependabot({ ignore: [] })).not.toThrow();
		expect(() =>
			validateRepoDependabot({ ignore: [{ name: "editorconfig", versions: ["4.0.3"] }, { name: "zod" }] })
		).not.toThrow();
	});

	it("refuses what is not an object, or has a key it does not know", () => {
		expect(bad([])).toThrow(/`repo\.dependabot` must be an object/);
		expect(bad({ groups: [] })).toThrow(/has no `groups`/);
	});

	it("refuses an ignore that is not a list of objects with a name", () => {
		expect(bad({ ignore: {} })).toThrow(/`repo\.dependabot\.ignore` must be a list/);
		expect(bad({ ignore: ["zod"] })).toThrow(/repo\.dependabot\.ignore\[0\]` must be an object/);
		expect(bad({ ignore: [{}] })).toThrow(/ignore\[0\]` needs a `name`/);
		expect(bad({ ignore: [{ name: " " }] })).toThrow(/needs a `name`/);
		expect(bad({ ignore: [{ name: "a", range: "1" }] })).toThrow(/has no `range`/);
	});

	it("refuses versions that are not a list of non-empty strings", () => {
		expect(bad({ ignore: [{ name: "a", versions: "1.0.0" }] })).toThrow(/`versions` must be a list/);
		expect(bad({ ignore: [{ name: "a", versions: [1] }] })).toThrow(/non-empty string/);
		expect(bad({ ignore: [{ name: "a", versions: [""] }] })).toThrow(/non-empty string/);
	});
});
