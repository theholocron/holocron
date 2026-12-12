import { describe, expect, it } from "vitest";

import { DEFAULT_THEME_ID, getThemePack, THEME_PACKS } from "./index";

describe("THEME_PACKS", () => {
	it("lists the default scheme", () => {
		expect(THEME_PACKS.map((pack) => pack.id)).toContain(DEFAULT_THEME_ID);
	});

	it("gives every scheme its own identifier", () => {
		const ids = THEME_PACKS.map((pack) => pack.id);

		expect(new Set(ids).size).toBe(ids.length);
	});

	for (const pack of THEME_PACKS) {
		it(`has the same colours in light and dark in ${pack.id}`, () => {
			expect(Object.keys(pack.dark).sort()).toEqual(Object.keys(pack.light).sort());
		});

		it(`has only CSS hex colours in ${pack.id}`, () => {
			for (const palette of [pack.light, pack.dark]) {
				for (const color of Object.values(palette)) {
					expect(color).toMatch(/^#[\da-f]{6}$/i);
				}
			}
		});
	}
});

describe("getThemePack", () => {
	it("finds a scheme by its identifier", () => {
		expect(getThemePack(DEFAULT_THEME_ID)?.id).toBe(DEFAULT_THEME_ID);
	});

	it("finds nothing for an unknown identifier", () => {
		expect(getThemePack("nope")).toBeUndefined();
	});

	it("looks in the schemes it is given", () => {
		expect(getThemePack(DEFAULT_THEME_ID, [])).toBeUndefined();
	});
});
