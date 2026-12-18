import { describe, expect, it } from "vitest";

import { renameCaller } from "./rename-caller.js";

const CALLER = [
	"name: deploy-preview",
	"",
	"concurrency:",
	"  group: preview-deploy-${{ github.event.pull_request.number }}",
	"",
	"jobs:",
	"  deploy-preview:",
	"    name: deploy-preview",
	"    uses: theholocron/holocron/.github/workflows/deploy-preview.yml@ci-v1",
	"",
].join("\n");

describe("renameCaller", () => {
	it("names the workflow and its concurrency group for the id and keeps the job", () => {
		const out = renameCaller(CALLER, "deploy-preview", "deploy-preview-api");
		expect(out).toContain("name: deploy-preview-api\n");
		expect(out).toContain("  group: deploy-preview-api-${{ github.event.pull_request.number }}");
		expect(out).toContain("    name: deploy-preview\n");
		expect(out).toContain("  deploy-preview:\n");
	});

	it("leaves a caller with no group alone but for the name", () => {
		const out = renameCaller("name: lint\non: push\n", "lint", "lint-two");
		expect(out).toBe("name: lint-two\non: push\n");
	});
});
