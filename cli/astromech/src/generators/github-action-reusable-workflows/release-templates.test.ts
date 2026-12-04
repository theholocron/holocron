import { describe, expect, it } from "vitest";

import { REUSABLE_WORKFLOWS } from "./github-action-reusable-workflows.js";

describe("REUSABLE_WORKFLOWS['release'] templates step (holocron#2934)", () => {
	const wf = REUSABLE_WORKFLOWS["release"]!;
	const releaseJob = wf.split("\n  republish:\n")[0]!;
	const step = releaseJob.split("      - name: Publish the templates\n")[1]!.split("\n\n")[0]!;

	it("declares the token as an optional secret", () => {
		expect(wf).toMatch(/HOLOCRON_TEMPLATES_TOKEN:\n\s+description: [\s\S]+?required: false/);
	});

	it("runs for the templates group only, after the release step and before the coverage steps", () => {
		expect(step).toContain("inputs.group == 'templates'");
		const at = (text: string) => releaseJob.indexOf(text);
		expect(at("- name: Release\n")).toBeLessThan(at("- name: Publish the templates"));
		expect(at("- name: Publish the templates")).toBeLessThan(at("name: Coverage for the release commit"));
	});

	it("publishes only from main; a dry run only reads, so it may run from any branch", () => {
		const condition = /if: \$\{\{ (.+) \}\}/.exec(step)![1]!;
		expect(condition).toBe("inputs.group == 'templates' && (github.ref_name == 'main' || inputs.dry-run == true)");
	});

	it("runs the built CLI's sync templates: --dry-run in the dry-run branch, --yes in the other", () => {
		expect(step).toMatch(
			/if \[ "\$DRY_RUN" = "true" \]; then\n\s+node cli\/cli\/dist\/cli\.mjs sync templates --dry-run\n\s+else\n\s+node cli\/cli\/dist\/cli\.mjs sync templates --yes\n\s+fi/
		);
		expect(step).toContain("DRY_RUN: ${{ inputs.dry-run }}");
	});

	it("hands the templates token to the CLI under the names it reads (user-sync for other repositories, admin for the GitHub source to start), never the release token", () => {
		expect(step).toContain("HOLOCRON_USER_SYNC_TOKEN: ${{ secrets.HOLOCRON_TEMPLATES_TOKEN }}");
		expect(step).toContain("HOLOCRON_ADMIN_TOKEN: ${{ secrets.HOLOCRON_TEMPLATES_TOKEN }}");
		expect(step).not.toContain("HOLOCRON_RELEASE_TOKEN");
	});
});
