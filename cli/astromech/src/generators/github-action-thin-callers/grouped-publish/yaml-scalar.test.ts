import { describe, expect, it } from "vitest";

import { yamlScalar } from "./yaml-scalar.js";

describe("yamlScalar", () => {
	it("writes booleans and plain text as they are", () => {
		expect(yamlScalar(true)).toBe("true");
		expect(yamlScalar(false)).toBe("false");
		expect(yamlScalar(12)).toBe("12");
		expect(yamlScalar("pnpm exec tsx scripts/render-spec.ts")).toBe("pnpm exec tsx scripts/render-spec.ts");
		expect(yamlScalar("http://localhost:3000,http://localhost:5174")).toBe(
			"http://localhost:3000,http://localhost:5174"
		);
	});

	it("single-quotes JSON, doubling a quote inside", () => {
		expect(yamlScalar('["a"]')).toBe(`'["a"]'`);
		expect(yamlScalar("{'a': 1}")).toBe(`'{''a'': 1}'`);
	});

	it("double-quotes a value YAML would misread: a colon and space, a trailing colon, a comment, a line break, a leading indicator", () => {
		expect(yamlScalar('echo "a: b"')).toBe(String.raw`"echo \"a: b\""`);
		expect(yamlScalar("render:")).toBe('"render:"');
		expect(yamlScalar("render # now")).toBe('"render # now"');
		expect(yamlScalar("a\nb")).toBe('"a\\nb"');
		expect(yamlScalar("*.json")).toBe('"*.json"');
		expect(yamlScalar("@scope/x")).toBe('"@scope/x"');
	});
});
