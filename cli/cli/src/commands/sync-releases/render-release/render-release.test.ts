import { describe, expect, it } from "vitest";

import { releaseMarker } from "../release-marker/index.js";
import { renderRelease } from "./render-release.js";

const packages = [
	{ name: "@theholocron/cli", version: "5.0.0-alpha.577", distTag: "alpha" },
	{ name: "@theholocron/kyber", version: "1.2.0", distTag: "latest" },
];

describe("renderRelease", () => {
	it("ends the message with the marker, links the release and lists a linked list item per package", () => {
		const r = renderRelease({ id: "v5.0.0-alpha.577", tag: "v5.0.0-alpha.577", repo: "o/r", packages });
		expect(r.message.split("\n").at(-1)).toBe(releaseMarker("v5.0.0-alpha.577"));
		expect(r.message).toContain("https://github.com/o/r/releases/tag/v5.0.0-alpha.577");
		expect(r.message).toContain("2 packages on alpha, latest");
		expect(r.threadName).toBe("v5.0.0-alpha.577");
		expect(r.lines).toEqual([
			"- [@theholocron/cli 5.0.0-alpha.577](https://www.npmjs.com/package/@theholocron/cli/v/5.0.0-alpha.577)",
			"- [@theholocron/kyber 1.2.0](https://www.npmjs.com/package/@theholocron/kyber/v/1.2.0)",
		]);
	});

	it("has no link without a tag", () => {
		const r = renderRelease({ id: "abc..def", repo: "o/r", packages: packages.slice(0, 1) });
		expect(r.message).not.toContain("https://");
		expect(r.message).toContain("1 package on alpha");
	});

	it("makes a marker that one id's prefix cannot match", () => {
		expect(releaseMarker("v1.0.0-alpha.1")).toBe("-# release [v1.0.0-alpha.1]");
		expect(releaseMarker("v1.0.0-alpha.10")).not.toContain(releaseMarker("v1.0.0-alpha.1"));
	});
});
