import { ConfigError } from "@theholocron/kyber/config";
import { describe, expect, it } from "vitest";

import { previewDomainPattern } from "./preview-domain-pattern.js";

const refusal = (value: unknown): string => {
	const err = (() => {
		try {
			previewDomainPattern(value, "deployment.previewDomain");
		} catch (e) {
			return e;
		}
	})();
	expect(err).toBeInstanceOf(ConfigError);
	return (err as ConfigError).message;
};

describe("previewDomainPattern", () => {
	it("splits a pattern into its first label and its zone", () => {
		expect(previewDomainPattern("<branch-slug>-<app>.rando-id.dev")).toEqual({
			pattern: "<branch-slug>-<app>.rando-id.dev",
			label: "<branch-slug>-<app>",
			zone: "rando-id.dev",
		});
		expect(previewDomainPattern("pr-<branch-slug>.a.b.example.dev").zone).toBe("a.b.example.dev");
	});

	it.each([
		[undefined, /a pattern like/],
		["", /a pattern like/],
		[42, /a pattern like/],
		["<branch-slug>.dev", /zone of at least two labels/],
		["<app>.rando-id.dev", /<branch-slug> exactly once/],
		["<branch-slug>-<branch-slug>.rando-id.dev", /<branch-slug> exactly once/],
		["<branch-slug>-<app>-<app>.rando-id.dev", /<app> may appear once/],
		["<branch-slug>-<other>.rando-id.dev", /placeholder other than/],
		["<Branch-slug>.rando-id.dev", /lowercase/],
		["<branch-slug>.<app>.rando-id.dev", /zone label/],
		["<branch-slug>_x.rando-id.dev", /first label/],
		["-<branch-slug>.rando-id.dev", /first label/],
		[`<branch-slug>.${"a".repeat(64)}.dev`, /at most 63/],
		[`<branch-slug>.${"a.".repeat(130)}dev`, /longer than 253/],
	])("refuses %j", (value, reason) => {
		const message = refusal(value);
		expect(message).toMatch(/^deployment\.previewDomain: /);
		expect(message).toMatch(reason);
	});
});
