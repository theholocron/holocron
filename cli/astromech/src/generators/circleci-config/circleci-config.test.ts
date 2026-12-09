import { describe, expect, it } from "vitest";

import { circleciConfig } from "./circleci-config.js";

const tasks = ["typecheck", "lint:code", "format", "test:unit"];

describe("circleciConfig", () => {
	it("writes nothing when ci.circleci is not set", () => {
		expect(circleciConfig({ tasks })).toBeUndefined();
		expect(circleciConfig({ tasks, ci: { aggregate: "none" } })).toBeUndefined();
	});

	it("starts with the generated header and the CircleCI version", () => {
		const text = circleciConfig({ tasks, ci: { circleci: {} } }) as string;
		expect(text.startsWith("# AUTO-GENERATED")).toBe(true);
		expect(text).toContain("# Tool:    holocron sync");
		expect(text).toContain("\nversion: 2.1\n");
	});

	it("gates the workflow on the cutover parameter in fallback mode, the default", () => {
		const text = circleciConfig({ tasks, ci: { circleci: {} } }) as string;
		expect(text).toContain("parameters:\n");
		expect(text).toContain("  holocron_cutover:\n    type: boolean\n    default: false\n");
		expect(text).toContain("workflows:\n  holocron:\n    when: << pipeline.parameters.holocron_cutover >>\n");
	});

	it.each(["side-by-side", "primary"] as const)("does not gate the workflow in %s mode", (mode) => {
		const text = circleciConfig({ tasks, ci: { circleci: { mode } } }) as string;
		expect(text).toContain("workflows:\n  holocron:\n    jobs:\n");
		expect(text).not.toContain("when: <<");
	});

	it("has one job per task, in CI order, and lists each in the workflow", () => {
		const text = circleciConfig({ tasks, ci: { circleci: {} } }) as string;
		const jobs = [...text.matchAll(/^ {2}([a-z-]+):\n {4}docker:/gm)].map((m) => m[1]);
		expect(jobs).toEqual(["typecheck", "lint-code", "test-unit"]);
		expect(text).toContain("    jobs:\n      - typecheck\n      - lint-code\n      - test-unit\n");
	});

	it("runs each task with holocron run, and a hosted task in its host's job", () => {
		const text = circleciConfig({ tasks, ci: { circleci: {} } }) as string;
		expect(text).toContain("pnpm exec holocron run lint:code || code=$?");
		expect(text).toContain("pnpm exec holocron run format --check || code=$?");
		expect(text).toContain("pnpm exec holocron run test:unit || code=$?");
	});

	it("uses the manifest's holocron script", () => {
		const text = circleciConfig({
			tasks: ["typecheck"],
			holocronScript: "node cli/cli/dist/cli.mjs",
			ci: { circleci: { prepare: ["pnpm build"] } },
		}) as string;
		expect(text).toContain("node cli/cli/dist/cli.mjs run typecheck || code=$?");
		expect(text).toContain('command: "pnpm build"');
	});

	it("posts each task's required context as a commit status, and still exits with the task's code", () => {
		const text = circleciConfig({ tasks, ci: { circleci: {} } }) as string;
		expect(text).toContain('context: "lint:code / Run eslint, actionlint and prettier"');
		expect(text).toContain(
			"https://api.github.com/repos/$CIRCLE_PROJECT_USERNAME/$CIRCLE_PROJECT_REPONAME/statuses/$CIRCLE_SHA1"
		);
		expect(text).toContain("Bearer $HOLOCRON_STATUS_TOKEN");
		expect(text).toContain('exit "$code"');
	});

	it("leaves out the status step with report: false and stops a job on the first failure", () => {
		const text = circleciConfig({ tasks, ci: { circleci: { report: false } } }) as string;
		expect(text).not.toContain("report-status");
		expect(text).not.toContain("api.github.com");
		expect(text).toContain("set -e\n            pnpm exec holocron run typecheck\n");
	});

	it("takes the image, the resource class and the pnpm version from the settings", () => {
		const text = circleciConfig(
			{ tasks, ci: { circleci: { image: "cimg/node:26.1", resourceClass: "large" } } },
			{ pnpmVersion: "10.34.4" }
		) as string;
		expect(text).toContain("- image: cimg/node:26.1");
		expect(text).toContain("resource_class: large");
		expect(text).toContain("npm install --global pnpm@10.34.4");
		expect(circleciConfig({ tasks, ci: { circleci: {} } })).toContain("- image: cimg/node:lts");
	});

	it("is valid with no runnable task: one job that only checks out", () => {
		const text = circleciConfig({ tasks: ["scan:code"], ci: { circleci: {} } }) as string;
		expect(text).toContain("holocron-nothing-to-run:");
		expect(text).toContain("      - holocron-nothing-to-run\n");
	});

	it("gives the same bytes twice", () => {
		const input = { tasks, ci: { circleci: { mode: "primary" as const } } };
		expect(circleciConfig(input)).toBe(circleciConfig(input));
	});
});
