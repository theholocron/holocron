import { describe, expect, it } from "vitest";

import { createAstromech } from "../../astromech.js";
import { inlineCaller } from "./inline-caller.js";

describe("inlineCaller", () => {
	const callers = (tasks: unknown[]) => createAstromech({ cwd: "/repo", config: { tasks } as never }).thinCallers();

	it("writes deploy-app's jobs into the repository, in the Environment the task names", () => {
		const text = callers([
			{ name: "deploy-app", inline: true, with: { apps: "api web", environment: "production" } },
		]).get("deploy-app.yml")!;
		expect(text).not.toContain("uses: theholocron/holocron/.github/workflows/");
		expect(text).not.toContain("secrets: inherit");
		expect(text).toContain("    environment: production\n");
		expect(text).toContain("          APPS: api web\n");
		expect(text).toContain(
			"  plan:\n    name: Decide what to deploy\n    if: ${{ github.event_name == 'workflow_dispatch'"
		);
		expect(text).toContain("uses: theholocron/holocron/ci/actions/setup@ci-v1");
	});

	it("leaves a task that does not ask for it a thin caller", () => {
		const text = callers([{ name: "deploy-app", with: { apps: "api" } }]).get("deploy-app.yml")!;
		expect(text).toContain("secrets: inherit");
	});

	it("inlines a task whose reusable has several jobs, and one with a long if", () => {
		const release = callers([{ name: "release", inline: true }]).get("release.yml")!;
		expect(release).toContain("jobs:\n  release:");
		expect(release).not.toContain("secrets: inherit");
		const preview = callers([
			{ name: "deploy-preview", inline: true, with: { label: "go", environment: "pr" } },
		]).get("deploy-preview.yml")!;
		expect(preview).toContain("github.event.label.name == 'go'");
	});

	it("names the task when the caller calls no reusable workflow Holocron hosts", () => {
		expect(() => inlineCaller("name: x\n\njobs:\n  a:\n    runs-on: ubuntu-latest\n", "x")).toThrow(
			/the caller of x names no reusable workflow/
		);
		expect(() =>
			inlineCaller("jobs:\n  a:\n    uses: theholocron/holocron/.github/workflows/nope.yml@ci-v1\n", "x")
		).toThrow(/the caller of x names no reusable workflow/);
	});
});
