import { describe, expect, it } from "vitest";

import { statusContexts } from "./status-contexts.js";

describe("statusContexts", () => {
	it("lists the two required aggregate statuses and an informational one per component, sorted", () => {
		expect(statusContexts({ components: ["zeta", "alpha"], documentation: "off" })).toEqual([
			{ name: "codecov/patch", required: true },
			{ name: "codecov/patch/alpha", required: false },
			{ name: "codecov/patch/zeta", required: false },
			{ name: "codecov/project", required: true },
		]);
	});

	it("lists only the aggregate statuses for no components", () => {
		expect(statusContexts({ components: [], documentation: "off" }).map((c) => c.name)).toEqual([
			"codecov/patch",
			"codecov/project",
		]);
	});

	it("adds the documentation statuses in warn mode, none of them required", () => {
		expect(statusContexts({ components: [], documentation: "warn" })).toEqual([
			{ name: "codecov/patch", required: true },
			{ name: "codecov/patch/documentation", required: false },
			{ name: "codecov/project", required: true },
			{ name: "codecov/project/documentation", required: false },
		]);
	});

	it("requires only the documentation patch status in required mode", () => {
		const required = statusContexts({ components: ["a"], documentation: "required" })
			.filter((context) => context.required)
			.map((context) => context.name);
		expect(required).toEqual(["codecov/patch", "codecov/patch/documentation", "codecov/project"]);
	});

	it("lists a name once when a component repeats or collides with the documentation flag", () => {
		const names = statusContexts({ components: ["a", "a", "documentation"], documentation: "required" }).map(
			(context) => context.name
		);
		expect(names).toEqual([
			"codecov/patch",
			"codecov/patch/a",
			"codecov/patch/documentation",
			"codecov/project",
			"codecov/project/documentation",
		]);
		expect(
			statusContexts({ components: ["documentation"], documentation: "required" }).find(
				(context) => context.name === "codecov/patch/documentation"
			)
		).toEqual({ name: "codecov/patch/documentation", required: true });
	});

	describe("from codecov.yml (#3331)", () => {
		const status = (body: string) => `coverage:\n  status:\n${body}`;
		const required = (codecovYml: string, requiredStatuses?: string[]) =>
			statusContexts({ components: [], documentation: "off", codecovYml }, requiredStatuses)
				.filter((context) => context.required)
				.map((context) => context.name);

		it("keeps the two defaults for a file that declares no project or patch status", () => {
			expect(required("codecov:\n  require_ci_to_pass: true\n")).toEqual(["codecov/patch", "codecov/project"]);
		});

		it("requires the bare contexts of the default blocks the file declares", () => {
			const yaml = status(
				"    project:\n      default:\n        target: auto\n    patch:\n      default:\n        target: 80%\n"
			);
			expect(required(yaml)).toEqual(["codecov/patch", "codecov/project"]);
		});

		it("lists a project status the file does not mention as the default, required", () => {
			expect(required(status("    patch:\n      default:\n        target: 80%\n"))).toEqual([
				"codecov/patch",
				"codecov/project",
			]);
		});

		it("lists no bare context for a kind that has only named blocks, and none of the named ones gate", () => {
			const yaml = status(
				"    project:\n      web:\n        target: auto\n    patch:\n      default:\n        target: 80%\n"
			);
			const all = statusContexts({ components: [], documentation: "off", codecovYml: yaml });
			expect(all).toEqual([
				{ name: "codecov/patch", required: true },
				{ name: "codecov/project/web", required: false },
			]);
		});

		it("lists nothing for a kind that is off", () => {
			const yaml = status("    project: off\n    patch:\n      default:\n        target: 80%\n");
			expect(statusContexts({ components: [], documentation: "off", codecovYml: yaml })).toEqual([
				{ name: "codecov/patch", required: true },
			]);
		});

		it("does not require an informational default", () => {
			const yaml = status("    project:\n      default:\n        informational: true\n");
			expect(required(yaml)).toEqual(["codecov/patch"]);
		});

		it("keeps this repository's required set: named documentation blocks, gated only by the docs mode", () => {
			const yaml = status(
				"    project:\n      default:\n        target: auto\n      documentation:\n        target: auto\n    patch:\n      default:\n        target: 80%\n      documentation:\n        target: 100%\n"
			);
			const names = (documentation: "warn" | "required") =>
				statusContexts({ components: ["a"], documentation, codecovYml: yaml })
					.filter((c) => c.required)
					.map((c) => c.name);
			expect(names("required")).toEqual(["codecov/patch", "codecov/patch/documentation", "codecov/project"]);
			expect(names("warn")).toEqual(["codecov/patch", "codecov/project"]);
		});
	});

	describe("requiredStatuses", () => {
		const input = { components: ["a"], documentation: "off" as const };

		it("requires exactly the named contexts and lists the rest as not required", () => {
			expect(statusContexts(input, ["codecov/patch"])).toEqual([
				{ name: "codecov/patch", required: true },
				{ name: "codecov/patch/a", required: false },
				{ name: "codecov/project", required: false },
			]);
		});

		it("adds a named context the rest does not know", () => {
			expect(
				statusContexts(input, ["codecov/patch", "codecov/project/web"]).find(
					(c) => c.name === "codecov/project/web"
				)
			).toEqual({
				name: "codecov/project/web",
				required: true,
			});
		});

		it("an empty list requires nothing", () => {
			expect(statusContexts(input, []).some((context) => context.required)).toBe(false);
		});
	});
});
