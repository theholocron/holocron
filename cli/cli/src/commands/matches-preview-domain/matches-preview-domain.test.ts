import { describe, expect, it } from "vitest";

import { previewDomainPattern } from "../preview-domain-pattern/index.js";
import { matchesPreviewDomain } from "./matches-preview-domain.js";

const pattern = previewDomainPattern("<branch-slug>-<app>.rando-id.dev");

describe("matchesPreviewDomain", () => {
	it("accepts a host the pattern makes", () => {
		expect(matchesPreviewDomain(pattern, "feat-x-rando-api.rando-id.dev")).toBe(true);
		expect(matchesPreviewDomain(pattern, "Feat-X-Rando-Api.rando-id.dev.")).toBe(true);
	});

	it("narrows <app> when the app is named", () => {
		expect(matchesPreviewDomain(pattern, "feat-x-rando-api.rando-id.dev", "rando-api")).toBe(true);
		expect(matchesPreviewDomain(pattern, "feat-x-rando-web.rando-id.dev", "rando-api")).toBe(false);
	});

	it.each([
		"rando-id.dev",
		"www.rando-id.dev",
		"a.b-rando-api.rando-id.dev",
		"feat-x-rando-api.other.dev",
		"feat-x-rando-api.evil-rando-id.dev",
		"x.rando-id.dev",
	])("refuses %s", (host) => {
		expect(matchesPreviewDomain(pattern, host, "rando-api")).toBe(false);
	});

	it("matches a pattern with no <app>", () => {
		expect(matchesPreviewDomain(previewDomainPattern("pr-<branch-slug>.a.dev"), "pr-feat-x.a.dev")).toBe(true);
		expect(matchesPreviewDomain(previewDomainPattern("pr-<branch-slug>.a.dev"), "feat-x.a.dev")).toBe(false);
	});
});
