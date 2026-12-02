import { describe, expect, it } from "vitest";

import { npmVersionUrl, packageLine } from "./package-line.js";

describe("npmVersionUrl", () => {
	it("is the version's page on npmjs.com, a scoped name as it is", () => {
		expect(npmVersionUrl({ name: "@theholocron/cli", version: "5.0.0-alpha.588" })).toBe(
			"https://www.npmjs.com/package/@theholocron/cli/v/5.0.0-alpha.588"
		);
		expect(npmVersionUrl({ name: "left-pad", version: "1.3.0" })).toBe(
			"https://www.npmjs.com/package/left-pad/v/1.3.0"
		);
	});
});

describe("packageLine", () => {
	it("is a list item whose text is the name and version and whose target is the version's npm page", () => {
		expect(packageLine({ name: "@theholocron/cli", version: "5.0.0-alpha.588", distTag: "alpha" })).toBe(
			"- [@theholocron/cli 5.0.0-alpha.588](https://www.npmjs.com/package/@theholocron/cli/v/5.0.0-alpha.588)"
		);
	});

	it("escapes the Markdown characters of a name so they cannot change the formatting", () => {
		const line = packageLine({ name: "@scope/my_pkg*[x]", version: "1.0.0", distTag: "latest" });
		expect(line.startsWith("- [@scope/my\\_pkg\\*\\[x\\] 1.0.0](")).toBe(true);
	});

	it("is one line, so a message made of lines is never cut inside a link", () => {
		expect(packageLine({ name: "@a/b", version: "1.0.0", distTag: "latest" })).not.toContain("\n");
	});
});
