import { describe, expect, it } from "vitest";

import { WORKFLOWS } from "./index.js";

/** `sync-specs` ran on no schedule once the default branch moved from `alpha` to `main`: the branch is read, never named. */
describe("sync-specs' branch", () => {
	const workflow = WORKFLOWS["sync-specs"] ?? "";

	it("opens its pull request against the default branch, not a named one", () => {
		expect(workflow).toContain("BASE_BRANCH: ${{ github.event.repository.default_branch || github.ref_name }}");
		expect(workflow).toContain('gh pr create --base "$BASE_BRANCH"');
		expect(workflow).not.toMatch(/--base alpha/);
	});
});
