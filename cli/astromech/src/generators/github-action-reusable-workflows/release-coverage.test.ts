import { describe, expect, it } from "vitest";

import { REUSABLE_WORKFLOWS } from "./github-action-reusable-workflows.js";

describe("REUSABLE_WORKFLOWS['release'] coverage for the release commit (holocron#3181)", () => {
	const releaseJob = REUSABLE_WORKFLOWS["release"]!.split("\n  republish:\n")[0]!;
	const step = (start: string) => releaseJob.split(start)[1]!.split("\n\n")[0]!;
	const install = step("      - name: Install Playwright\n");
	const coverage = step("        name: Coverage for the release commit\n");

	it("installs Playwright's browser before the tests, and only where there is a release commit and Playwright", () => {
		expect(releaseJob.indexOf("- name: Install Playwright")).toBeLessThan(
			releaseJob.indexOf("name: Coverage for the release commit")
		);
		expect(install).toContain("if: ${{ steps.release.outputs.commit != '' }}");
		expect(install).toContain("if pnpm exec playwright --version >/dev/null 2>&1; then");
		expect(install).toContain("pnpm exec playwright install chromium --with-deps");
	});

	it("never fails the job after publishing, so the announce and deploy jobs still run", () => {
		expect(install).toContain("continue-on-error: true");
		expect(coverage).toContain("continue-on-error: true");
	});
});
