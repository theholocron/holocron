import { describe, expect, it } from "vitest";

import { githubAppName } from "./github-app-name.js";

describe("githubAppName", () => {
	it("joins the organization and the entry's name into one lower-case slug", () => {
		expect(githubAppName("theholocron", "Sentinel - preview")).toBe("theholocron-sentinel-preview");
	});

	it("uses the entry's name alone when there is no organization", () => {
		expect(githubAppName(undefined, "Sentinel - preview")).toBe("sentinel-preview");
	});

	it("cuts to GitHub's 34 characters and never ends on a hyphen", () => {
		const name = githubAppName("theholocron", "Sentinel - a very long preview instance name");
		expect(name.length).toBeLessThanOrEqual(34);
		expect(name).toBe("theholocron-sentinel-a-very-long-p");
		expect(githubAppName("abcdefghijklmnopqrstuvwxyz", "x yz")).toBe("abcdefghijklmnopqrstuvwxyz-x-yz");
		expect(githubAppName("abcdefghijklmnopqrstuvwxyz1234567", "z")).toBe("abcdefghijklmnopqrstuvwxyz1234567");
	});

	it("falls back to a fixed name when nothing in the name survives", () => {
		expect(githubAppName(undefined, "---")).toBe("holocron-app");
	});
});
