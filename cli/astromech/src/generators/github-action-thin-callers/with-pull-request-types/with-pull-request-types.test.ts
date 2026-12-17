import { describe, expect, it } from "vitest";

import { runsWhenReady, withPullRequestTypes } from "./with-pull-request-types.js";

const BARE = "name: x\n\non:\n  push:\n    branches: [main]\n  pull_request:\n\nconcurrency:\n  group: x\n";
const READY = BARE.replace(
	"  pull_request:\n",
	"  pull_request:\n    types: [opened, synchronize, reopened, ready_for_review]\n"
);

describe("runsWhenReady()", () => {
	it("is true for test:visual, whose reusable skips a draft", () => {
		expect(runsWhenReady("test:visual")).toBe(true);
	});

	it("is true for test:unit only with the user-flow leg on", () => {
		expect(runsWhenReady("test:unit", { "run-user-flow": true })).toBe(true);
		expect(runsWhenReady("test:unit", { "run-user-flow": false })).toBe(false);
		expect(runsWhenReady("test:unit", { "run-storybook": true })).toBe(false);
		expect(runsWhenReady("test:unit")).toBe(false);
	});

	it("is false for any other task", () => {
		expect(runsWhenReady("typecheck", { "run-user-flow": true })).toBe(false);
	});
});

describe("withPullRequestTypes()", () => {
	it("adds ready_for_review to test:unit when it runs the user-flow leg", () => {
		expect(withPullRequestTypes(BARE, "test:unit", { "run-user-flow": true })).toBe(READY);
	});

	it("leaves a test:unit caller with the default types otherwise", () => {
		expect(withPullRequestTypes(BARE, "test:unit")).toBe(BARE);
	});

	it("takes ready_for_review out of a caller that does not need it", () => {
		expect(withPullRequestTypes(READY, "test:unit")).toBe(BARE);
	});

	it("keeps ready_for_review on test:visual", () => {
		expect(withPullRequestTypes(READY, "test:visual")).toBe(READY);
	});

	it("does not touch another task's caller", () => {
		expect(withPullRequestTypes(BARE, "typecheck", { "run-user-flow": true })).toBe(BARE);
	});
});
