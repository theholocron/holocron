import { describe, expect, it } from "vitest";

import { servesDefaultBranch } from "./serves-default-branch.js";

const on = (branch: string) => ({ repository: { default_branch: branch } });

describe("servesDefaultBranch", () => {
	it("serves every repository when the setting is unset, empty or blank", () => {
		for (const setting of [undefined, "", "  ", " , "]) {
			expect(servesDefaultBranch(setting, on("alpha"))).toEqual({ serves: true, defaultBranch: "alpha" });
			expect(servesDefaultBranch(setting, on("main")).serves).toBe(true);
		}
	});

	it("serves a repository whose default branch is listed, and no other", () => {
		expect(servesDefaultBranch("alpha", on("alpha"))).toEqual({ serves: true, defaultBranch: "alpha" });
		expect(servesDefaultBranch("alpha", on("main"))).toEqual({ serves: false, defaultBranch: "main" });
		expect(servesDefaultBranch("main", on("alpha")).serves).toBe(false);
	});

	it("reads a comma separated list, ignoring spaces, and matches the whole name", () => {
		expect(servesDefaultBranch("main, alpha ,beta", on("alpha")).serves).toBe(true);
		expect(servesDefaultBranch("main,beta", on("alpha")).serves).toBe(false);
		expect(servesDefaultBranch("alpha", on("alpha-2")).serves).toBe(false);
	});

	it("always serves a delivery that is not about a repository, such as an organization event", () => {
		expect(servesDefaultBranch("alpha", { organization: { login: "theholocron" } })).toEqual({ serves: true });
		expect(servesDefaultBranch("alpha", {})).toEqual({ serves: true });
	});

	it("serves a delivery with no payload at all, rather than throwing", () => {
		expect(servesDefaultBranch("alpha", undefined)).toEqual({ serves: true });
	});

	it("always serves a payload that does not say the default branch", () => {
		expect(servesDefaultBranch("alpha", { repository: {} })).toEqual({ serves: true });
		expect(servesDefaultBranch("alpha", { repository: { default_branch: 3 } })).toEqual({ serves: true });
		expect(servesDefaultBranch("alpha", { repository: null })).toEqual({ serves: true });
	});
});
