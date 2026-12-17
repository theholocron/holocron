import { describe, expect, it } from "vitest";

import { DEFAULT_MERGE_METHODS, repoSettingsFor } from "./repo-settings-for.js";

describe("repoSettingsFor", () => {
	it("allows squash only by default", () => {
		expect(DEFAULT_MERGE_METHODS).toEqual(["squash"]);
		for (const ruleset of [undefined, {}]) {
			const settings = repoSettingsFor(ruleset);
			expect(settings.allow_squash_merge).toBe(true);
			expect(settings.allow_merge_commit).toBe(false);
			expect(settings.allow_rebase_merge).toBe(false);
		}
	});

	it("makes the squash commit subject the pull request title and its body the pull request body", () => {
		const settings = repoSettingsFor(undefined);
		expect(settings.squash_merge_commit_title).toBe("PR_TITLE");
		expect(settings.squash_merge_commit_message).toBe("PR_BODY");
	});

	it("follows an explicit list", () => {
		const settings = repoSettingsFor({ mergeMethods: ["squash", "rebase"] });
		expect(settings.allow_squash_merge).toBe(true);
		expect(settings.allow_merge_commit).toBe(false);
		expect(settings.allow_rebase_merge).toBe(true);
		const merge = repoSettingsFor({ mergeMethods: ["merge"] });
		expect(merge.allow_squash_merge).toBe(false);
		expect(merge.allow_merge_commit).toBe(true);
		expect(merge.allow_rebase_merge).toBe(false);
	});

	it("keeps the other balanced settings", () => {
		const settings = repoSettingsFor({ mergeMethods: ["merge"] });
		expect(settings.delete_branch_on_merge).toBe(true);
		expect(settings.allow_auto_merge).toBe(true);
	});
});
