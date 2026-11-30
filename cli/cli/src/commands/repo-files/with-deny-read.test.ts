import { describe, expect, it } from "vitest";

import { denyReadRule, withDenyRead } from "./with-deny-read.js";

const PATH = "~/.config/holocron/**";

describe("withDenyRead", () => {
	it("makes the permissions and the list when the file has neither", () => {
		expect(withDenyRead({}, [PATH])).toEqual({ permissions: { deny: [denyReadRule(PATH)] } });
	});

	it("names the rule the way Claude Code reads it", () => {
		expect(denyReadRule("~/.config/holocron/**")).toBe("Read(~/.config/holocron/**)");
	});

	it("keeps every other setting, the allow list and the rules already there, and adds after them", () => {
		const settings = {
			model: "x",
			hooks: { PreToolUse: [] },
			permissions: { allow: ["Bash(ls)"], deny: ["Read(./.env)"], defaultMode: "plan" },
		};
		expect(withDenyRead(settings, [PATH, "~/.ssh/**"])).toEqual({
			model: "x",
			hooks: { PreToolUse: [] },
			permissions: {
				allow: ["Bash(ls)"],
				deny: ["Read(./.env)", denyReadRule(PATH), "Read(~/.ssh/**)"],
				defaultMode: "plan",
			},
		});
	});

	it("changes nothing a second time, and adds only the rule that is missing", () => {
		const once = withDenyRead({}, [PATH]);
		expect(withDenyRead(once, [PATH])).toBe(once);
		expect(withDenyRead(once, [PATH, "~/.ssh/**"])).toEqual({
			permissions: { deny: [denyReadRule(PATH), "Read(~/.ssh/**)"] },
		});
	});

	it("is the file itself for no paths", () => {
		const settings = { a: 1 };
		expect(withDenyRead(settings, [])).toBe(settings);
	});

	it.each([
		["a file that is not an object", [], /not a JSON object/],
		["a file that is null", null, /not a JSON object/],
		["permissions that is not an object", { permissions: [] }, /`permissions`.*not an object/],
		["a deny that is not a list", { permissions: { deny: "x" } }, /`permissions.deny`.*not a list/],
	])("refuses %s, so a hand-edited file is never replaced", (_name, settings, message) => {
		expect(() => withDenyRead(settings, [PATH])).toThrow(message);
	});
});
