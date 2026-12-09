import { describe, expect, it } from "vitest";

import { DCO_CHECK } from "../required-checks/index.js";
import { aggregateChecks } from "./aggregate-checks.js";

describe("aggregateChecks", () => {
	it("waits on nothing for an empty manifest", () => {
		expect(aggregateChecks({})).toEqual({ expected: [], statuses: [] });
	});

	it("takes the id of each required task: the caller job name (the id) before ` / `", () => {
		expect(
			aggregateChecks({
				tasks: [
					{ name: "typecheck", required: true },
					{ name: "test:unit", required: true },
					{ name: "sourceQuality.formatting" },
				],
			})
		).toEqual({ expected: ["typecheck", "test:unit"], statuses: [] });
	});

	it("waits on `lint:markdown` and `lint:editorconfig` separately, and on `lint:code` for `format`", () => {
		expect(
			aggregateChecks({
				tasks: [
					{ name: "lint:editorconfig", required: true },
					{ name: "lint:markdown", required: true },
					{ name: "format", required: true },
				],
			})
		).toEqual({ expected: ["lint:editorconfig", "lint:markdown", "lint:code"], statuses: [] });
	});

	it("sends the `codecov/` extras to `statuses` and the other extras to `expected` by their id", () => {
		expect(
			aggregateChecks({
				tasks: [{ name: "typecheck", required: true }],
				extraRequiredChecks: [
					"codecov/patch",
					"codecov/project",
					"codecov/patch/documentation",
					"Dependency catalogs / Check",
					"Generated files / Check",
				],
			})
		).toEqual({
			expected: ["typecheck", "Dependency catalogs", "Generated files"],
			statuses: ["codecov/patch", "codecov/project", "codecov/patch/documentation"],
		});
	});

	it("does not wait on the DCO check, which stays its own required context, in either spelling", () => {
		expect(aggregateChecks({ extraRequiredChecks: [DCO_CHECK, "DCO"] })).toEqual({ expected: [], statuses: [] });
	});

	it("keeps an extra that has no ` / ` whole, drops `DCO`, and lists an id once", () => {
		expect(
			aggregateChecks({
				extraRequiredChecks: ["tsdown (every workspace)", "DCO", "Generated files / A", "Generated files / B"],
			})
		).toEqual({ expected: ["tsdown (every workspace)", "Generated files"], statuses: [] });
	});

	it("marks taskStatuses only when `ci.circleci.aggregateStatuses` is true, and leaves the result alone otherwise", () => {
		const tasks = [{ name: "typecheck", required: true }];
		const plain = { expected: ["typecheck"], statuses: [] };
		expect(aggregateChecks({ tasks })).toEqual(plain);
		expect(aggregateChecks({ tasks, ci: { circleci: {} } })).toEqual(plain);
		expect(aggregateChecks({ tasks, ci: { circleci: { aggregateStatuses: false } } })).toEqual(plain);
		expect(aggregateChecks({ tasks, ci: { circleci: { aggregateStatuses: true } } })).toEqual({
			...plain,
			taskStatuses: true,
		});
	});

	it("takes the statuses from the provider when it reports them, and adds its required ones", () => {
		expect(
			aggregateChecks(
				{
					tasks: [{ name: "typecheck", required: true }],
					extraRequiredChecks: ["cov/patch", "codecov/patch", "Generated files / Check"],
				},
				[
					{ name: "cov/patch", required: true },
					{ name: "cov/project", required: true },
					{ name: "cov/patch/a", required: false },
				]
			)
		).toEqual({
			expected: ["typecheck", "codecov/patch", "Generated files"],
			statuses: ["cov/patch", "cov/project"],
		});
	});
});
