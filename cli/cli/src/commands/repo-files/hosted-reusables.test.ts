import { describe, expect, it } from "vitest";

import { hostedReusableFile } from "./hosted-reusables.js";

describe("hostedReusableFile", () => {
	const content = [
		"      - uses: theholocron/.github/.github/actions/setup@main",
		"      - uses: theholocron/.github/.github/actions/codecov-upload@main",
		"",
	].join("\n");

	it("writes the text it is given, whose actions are already resolved (hostedActionRefs)", () => {
		expect(hostedReusableFile("test:unit", content)).toContain(content);
	});

	it("keeps the generated header and the source marker", () => {
		const file = hostedReusableFile("test:unit", content);
		expect(file).toContain("ci/workflows/test/unit.yml");
		expect(file).toContain("# Source package: .\n\n");
	});
});
