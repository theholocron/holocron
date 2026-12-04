import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { REUSABLE_ACTIONS, REUSABLE_WORKFLOWS } from "../github-action-reusable-workflows/index.js";
import { WORKFLOW_TEMPLATES } from "../github-action-thin-callers/index.js";
import {
	CI_HOME,
	CI_TARGET,
	type CiHome,
	DEFAULT_ORG,
	DOT_GITHUB_REPO,
	HOLOCRON_REPO,
	localize,
	reusableWorkflowRef,
} from "./ci-ref.js";

const MOVED: CiHome = {
	workflows: "acme/central/.github/workflows",
	actions: "acme/central/ci/actions",
	ref: "ci-v1",
};

/** How the templates spelled a reference until #2904; no file may now. */
const LITERAL = "theholocron/.github/.github/";

describe("the org coordinates", () => {
	it("are built from the one org slug", () => {
		expect(DEFAULT_ORG).toBe("theholocron");
		expect(DOT_GITHUB_REPO).toBe("theholocron/.github");
		expect(HOLOCRON_REPO).toBe("theholocron/holocron");
	});

	it("are what the target home spells", () => {
		expect(CI_TARGET.workflows).toBe(`${HOLOCRON_REPO}/.github/workflows`);
		expect(CI_TARGET.actions).toBe(`${HOLOCRON_REPO}/ci/actions`);
	});
});

describe("CI_HOME", () => {
	it("is the flat names in theholocron/holocron at ci-v1, where the callers are written to call", () => {
		expect(CI_HOME).toEqual(CI_TARGET);
		expect(CI_HOME).toEqual({
			workflows: "theholocron/holocron/.github/workflows",
			actions: "theholocron/holocron/ci/actions",
			ref: "ci-v1",
		});
	});

	it("is a copy, so changing one cannot move the other", () => {
		expect(CI_HOME).not.toBe(CI_TARGET);
	});
});

describe("reusableWorkflowRef", () => {
	it("leaves no dotted legacy name in what a hosting repo calls", () => {
		const calls = Object.values(WORKFLOW_TEMPLATES).flatMap(
			(text) => localize(text).match(/workflows\/[\w.-]+/g) ?? []
		);
		expect(calls.length).toBeGreaterThan(20);
		expect(calls.filter((call) => /^workflows\/[\w-]+\.[\w-]+\.yml$/.test(call))).toEqual([]);
	});

	it("builds a reusable workflow reference from the flat name", () => {
		expect(reusableWorkflowRef("deploy.yml")).toBe("theholocron/holocron/.github/workflows/deploy.yml@ci-v1");
		expect(reusableWorkflowRef("deploy.yml", MOVED)).toBe("acme/central/.github/workflows/deploy.yml@ci-v1");
		expect(reusableWorkflowRef("preview.yml", MOVED)).toBe("acme/central/.github/workflows/preview.yml@ci-v1");
	});
});

describe("localize", () => {
	it("points a reference to a hosted workflow at the file in the same checkout", () => {
		expect(localize("    uses: theholocron/holocron/.github/workflows/test-unit.yml@ci-v1")).toBe(
			"    uses: ./.github/workflows/test-unit.yml"
		);
		expect(localize("uses: acme/central/.github/workflows/mark-stale.yml@ci-v1", MOVED)).toBe(
			"uses: ./.github/workflows/mark-stale.yml"
		);
	});

	it("reads the home it is given, so a reference at the frozen home is left alone by default", () => {
		const text = "uses: theholocron/.github/.github/workflows/verification.unitTests.yml@main";
		expect(localize(text)).toBe(text);
		expect(localize(text, { workflows: `${DOT_GITHUB_REPO}/.github/workflows`, actions: "", ref: "main" })).toBe(
			"uses: ./.github/workflows/verification.unitTests.yml"
		);
	});

	it("leaves a composite action on its full ref, since a called reusable cannot see this checkout", () => {
		const action = "uses: theholocron/holocron/ci/actions/setup@ci-v1";
		expect(localize(action)).toBe(action);
	});

	it("leaves a reference to some other home alone", () => {
		const text = "uses: someone/else/.github/workflows/x.yml@main";
		expect(localize(text)).toBe(text);
	});

	it("rewrites every workflow reference of every caller, and none of its other lines", () => {
		const bad = Object.entries(WORKFLOW_TEMPLATES)
			.filter(([, text]) => {
				const local = localize(text);
				return local.includes(`${CI_HOME.workflows}/`) || local.split("\n").length !== text.split("\n").length;
			})
			.map(([name]) => name);
		expect(bad).toEqual([]);
	});
});

describe("no template spells the old home", () => {
	const templates: Array<[string, string]> = [
		...Object.entries(WORKFLOW_TEMPLATES),
		...Object.entries(REUSABLE_WORKFLOWS),
		...Object.entries(REUSABLE_ACTIONS),
	];

	it("calls every hosted file at the ref of CI_HOME, none in the frozen copies", () => {
		expect(templates.filter(([, text]) => text.includes(LITERAL)).map(([name]) => name)).toEqual([]);
	});

	it("covers enough templates for the check above to mean something", () => {
		expect(templates.length).toBeGreaterThan(50);
		expect(templates.filter(([, text]) => text.includes(CI_HOME.ref)).length).toBeGreaterThan(30);
	});
});

describe("no other source spells the old home", () => {
	const root = fileURLToPath(new URL("../..", import.meta.url));

	function* sources(dir: string): Generator<string> {
		for (const entry of readdirSync(dir, { withFileTypes: true })) {
			const path = join(dir, entry.name);
			if (entry.isDirectory()) {
				if (entry.name !== "templates") yield* sources(path);
			} else if (/\.ts$/.test(entry.name) && !/\.test\.ts$/.test(entry.name)) {
				yield path;
			}
		}
	}

	it("keeps `theholocron/.github/.github/` out of every TypeScript source", () => {
		const offenders = [...sources(root)]
			.filter((file) => readFileSync(file, "utf8").includes(LITERAL))
			.map((file) => relative(root, file));
		expect(offenders).toEqual([]);
	});
});
