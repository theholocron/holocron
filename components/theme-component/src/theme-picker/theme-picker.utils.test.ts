import { describe, expect, it } from "vitest";

import { TEST_PACKS } from "../testing/tamagui";
import { DEFAULT_PREFS } from "../theme-prefs/theme-prefs.utils";
import { PICKER_MODES, pickerSections } from "./theme-picker.utils";

const winter = TEST_PACKS.find((pack) => pack.id === "winter-holidays")!;

describe("pickerSections", () => {
	it("puts the default first and every other scheme under more", () => {
		const sections = pickerSections(TEST_PACKS, DEFAULT_PREFS, []);

		expect(sections.defaults).toEqual({ label: "Holocron", selection: "default" });
		expect(sections.more.map((row) => row.selection)).toEqual(["winter-holidays", "halloween", "ocean"]);
		expect(sections.inSeason).toEqual([]);
		expect(sections.saved).toEqual([]);
		expect(sections.unsavedShuffle).toBeUndefined();
	});

	it("lifts the schemes in season out of the rest", () => {
		const sections = pickerSections(TEST_PACKS, DEFAULT_PREFS, [winter]);

		expect(sections.inSeason).toEqual([{ label: "Winter Holidays", selection: "winter-holidays" }]);
		expect(sections.more.map((row) => row.selection)).toEqual(["halloween", "ocean"]);
	});

	it("lists the saved schemes, but not the default or one in season, which are listed already", () => {
		const prefs = { ...DEFAULT_PREFS, saved: ["default", "winter-holidays", "ocean", "seed:abc1"] };
		const sections = pickerSections(TEST_PACKS, prefs, [winter]);

		expect(sections.saved).toEqual([
			{ label: "Ocean", selection: "ocean" },
			{ label: "Shuffled", selection: "seed:abc1" },
		]);
		expect(sections.more.map((row) => row.selection)).toEqual(["halloween"]);
	});

	it("shows a chosen shuffle that is not saved", () => {
		const unsaved = pickerSections(TEST_PACKS, { ...DEFAULT_PREFS, selection: "seed:abc1" }, []);
		const saved = pickerSections(
			TEST_PACKS,
			{ ...DEFAULT_PREFS, selection: "seed:abc1", saved: ["seed:abc1"] },
			[]
		);

		expect(unsaved.unsavedShuffle).toEqual({ label: "Shuffled", selection: "seed:abc1" });
		expect(saved.unsavedShuffle).toBeUndefined();
	});

	it("names a saved selection that is no longer offered by its identifier", () => {
		const sections = pickerSections(TEST_PACKS, { ...DEFAULT_PREFS, saved: ["gone"] }, []);

		expect(sections.saved).toEqual([{ label: "gone", selection: "gone" }]);
	});

	it("calls the default scheme by its identifier when the list has none", () => {
		expect(pickerSections([], DEFAULT_PREFS, []).defaults.label).toBe("default");
	});
});

describe("PICKER_MODES", () => {
	it("offers light, dark and system", () => {
		expect(PICKER_MODES.map((mode) => mode.value)).toEqual(["light", "dark", "system"]);
	});
});
