import { describe, expect, it } from "vitest";

import { appSource } from "./app-source.js";

describe("appSource", () => {
	it("is files when the option is absent, so Sentinel keeps its upload", () => {
		expect(appSource("sentinel", {})).toBe("files");
		expect(appSource("sentinel", { domain: "x.example" })).toBe("files");
	});

	it("reads files and git", () => {
		expect(appSource("api", { source: "files" })).toBe("files");
		expect(appSource("api", { source: "git" })).toBe("git");
	});

	it("refuses any other value and names the app", () => {
		expect(() => appSource("api", { source: "ftp" })).toThrow(/api: .*"files" or "git", got "ftp"/);
		expect(() => appSource("api", { source: 1 })).toThrow(/got 1/);
	});
});
