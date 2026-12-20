import { describe, expect, it } from "vitest";

import { summarizeDeploy } from "./deploy-summary.js";

describe("summarizeDeploy", () => {
	it("lists each app as deployed, failed or not reached", () => {
		const lines = summarizeDeploy({
			results: [{ app: "api", status: "ok" }, { app: "web", status: "fail" }, { app: "admin" }],
			targets: ["production"],
		});
		const text = lines.join("\n");
		expect(lines[0]).toContain("Summary");
		expect(text).toContain("api: deployed");
		expect(text).toContain("web: failed");
		expect(text).toContain("admin: not reached");
	});

	it("says production is on mixed releases and names which apps are on the new commit and which are not", () => {
		const lines = summarizeDeploy({
			results: [
				{ app: "api", status: "ok" },
				{ app: "web", status: "fail" },
				{ app: "admin", status: "ok" },
			],
			targets: ["production"],
		});
		expect(lines.at(-1)).toContain(
			"production is now on mixed releases. On the new commit: api, admin. Not on it: web."
		);
	});

	it("counts an app the run never reached as not on the new commit", () => {
		const lines = summarizeDeploy({
			results: [{ app: "api", status: "ok" }, { app: "web" }],
			targets: ["production", "preview"],
		});
		expect(lines.at(-1)).toContain(
			"production + preview is now on mixed releases. On the new commit: api. Not on it: web."
		);
	});

	it("adds no mixed-releases line when every app deployed", () => {
		const lines = summarizeDeploy({
			results: [
				{ app: "api", status: "ok" },
				{ app: "web", status: "ok" },
			],
			targets: ["production"],
		});
		expect(lines).toHaveLength(3);
		expect(lines.join("\n")).not.toContain("mixed");
	});

	it("adds no mixed-releases line when none deployed", () => {
		const lines = summarizeDeploy({
			results: [{ app: "api", status: "fail" }, { app: "web" }],
			targets: ["production"],
		});
		expect(lines.join("\n")).not.toContain("mixed");
	});

	it("reads a dry run and an app with nothing to deploy as neither on the new commit nor off it", () => {
		const lines = summarizeDeploy({
			results: [
				{ app: "api", status: "dry-run" },
				{ app: "council", status: "nothing" },
				{ app: "web", status: "ok" },
			],
			targets: ["preview"],
		});
		const text = lines.join("\n");
		expect(text).toContain("api: would deploy (dry run)");
		expect(text).toContain("council: nothing to deploy");
		expect(text).not.toContain("mixed");
	});
});
