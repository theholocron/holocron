import { describe, expect, it } from "vitest";

import { spectralPlan } from "./spectral-plan.js";

describe("spectralPlan", () => {
	it("is not configured without a spec, or with a blank or non-string one", () => {
		expect(spectralPlan({}, true).status).toBe("unconfigured");
		expect(spectralPlan({ spec: "  " }, true).status).toBe("unconfigured");
		expect(spectralPlan({ spec: 3 }, true).status).toBe("unconfigured");
	});

	it("rejects a fail-severity Spectral does not take", () => {
		const plan = spectralPlan({ spec: "a.json", "fail-severity": "fatal" }, false);
		expect(plan).toEqual({
			status: "invalid",
			message: 'fail-severity must be error, warn, info, hint, not "fatal"',
		});
	});

	it("expresses rando's spec lint exactly", () => {
		const plan = spectralPlan(
			{
				prepare: "pnpm exec tsx scripts/render-spec.ts",
				spec: "apps/api/.openapi-rendered.json",
				ruleset: ".spectral.yaml",
			},
			true
		);
		expect(plan).toEqual({
			status: "ready",
			tool: "spectral",
			script: [
				"set -e",
				"pnpm exec tsx scripts/render-spec.ts",
				`[ -f 'apps/api/.openapi-rendered.json' ] || { echo "the OpenAPI spec apps/api/.openapi-rendered.json does not exist" >&2; exit 1; }`,
				"spectral lint --ruleset '.spectral.yaml' --fail-severity error 'apps/api/.openapi-rendered.json'",
			].join("\n"),
		});
	});

	it("uses .spectral.yaml when the repo has it and none is named", () => {
		const plan = spectralPlan({ spec: "a.json", "fail-severity": "warn" }, true);
		expect((plan as { script: string }).script).toContain(
			"--ruleset '.spectral.yaml' --fail-severity warn 'a.json'"
		);
	});

	it("writes spectral:oas to a temporary ruleset when there is none", () => {
		const { script } = spectralPlan({ spec: "a.json" }, false) as { script: string };
		expect(script).toContain(`printf 'extends: ["spectral:oas"]\\n' > "$dir/ruleset.yaml"`);
		expect(script).toContain(`spectral lint --ruleset "$dir/ruleset.yaml" --fail-severity error 'a.json'`);
		expect(script).not.toContain("prepare");
	});

	it("quotes a path with a quote in it", () => {
		const { script } = spectralPlan({ spec: "it's.json", ruleset: "r.yaml" }, false) as { script: string };
		expect(script).toContain(`'it'\\''s.json'`);
	});
});
