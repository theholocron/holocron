import { describe, expect, it, vi } from "vitest";

import { propertySyncSkip } from "./property-sync-skip.js";

describe("propertySyncSkip", () => {
	it("skips when the config turns sync off, without asking the organization", async () => {
		const orgHasPropertyDefinitions = vi.fn(async () => true);
		const why = await propertySyncSkip({ repo: { properties: { sync: false } } }, { orgHasPropertyDefinitions });
		expect(why).toContain("is off");
		expect(orgHasPropertyDefinitions).not.toHaveBeenCalled();
	});

	it("skips, naming the cause, when the organization defines none", async () => {
		const why = await propertySyncSkip({}, { orgHasPropertyDefinitions: async () => false });
		expect(why).toContain("defines no custom properties");
	});

	it("runs when the organization defines some, cannot be read, or the provider cannot say", async () => {
		expect(await propertySyncSkip({}, { orgHasPropertyDefinitions: async () => true })).toBeUndefined();
		expect(await propertySyncSkip({}, { orgHasPropertyDefinitions: async () => undefined })).toBeUndefined();
		expect(await propertySyncSkip({}, {})).toBeUndefined();
		expect(await propertySyncSkip({ repo: { properties: { sync: true } } }, {})).toBeUndefined();
	});
});
