import { ConfigError } from "@theholocron/kyber/config";
import { describe, expect, it } from "vitest";

import { previewDomainPattern } from "../preview-domain-pattern/index.js";
import { previewHostname } from "./preview-hostname.js";

const pattern = previewDomainPattern("<branch-slug>-<app>.rando-id.dev");

describe("previewHostname", () => {
	it("puts the slug and the app in", () => {
		expect(previewHostname(pattern, { branch: "Feat/Add Login", app: "rando-api" })).toBe(
			"feat-add-login-rando-api.rando-id.dev"
		);
	});

	it("needs no app for a pattern without <app>", () => {
		expect(previewHostname(previewDomainPattern("pr-<branch-slug>.a.dev"), { branch: "x/y" })).toBe("pr-x-y.a.dev");
	});

	it("keeps the first label within 63 characters for a long branch", () => {
		const host = previewHostname(pattern, { branch: "a".repeat(200), app: "web" });
		expect(host.split(".")[0]).toHaveLength(63);
		expect(host.endsWith("-web.rando-id.dev")).toBe(true);
	});

	it("refuses a missing app", () => {
		expect(() => previewHostname(pattern, { branch: "x" })).toThrow(ConfigError);
	});

	it("refuses an app name that leaves no room", () => {
		expect(() => previewHostname(pattern, { branch: "x", app: "a".repeat(60) })).toThrow(/no room/);
	});
});
