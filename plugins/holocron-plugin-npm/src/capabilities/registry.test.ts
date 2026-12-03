import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createNpmClient } from "../rest.js";
import { NpmRegistry } from "./registry.js";

const registry = (responses: Parameters<typeof stubFetch>[0]) => {
	const { fetch, calls } = stubFetch(responses);
	return { registry: new NpmRegistry(() => createNpmClient({ token: "npm-tok", fetch })), calls };
};

describe("NpmRegistry", () => {
	it("is the npm provider of the registry capability", () => {
		const { registry: cap } = registry([]);
		expect(cap.key).toBe("registry");
		expect(cap.providerName).toBe("npm");
	});

	it("whoami returns only the user name", async () => {
		const { registry: cap, calls } = registry([{ body: { username: "holocron-bot", extra: "ignored" } }]);
		expect(await cap.whoami()).toEqual({ username: "holocron-bot" });
		expect(new URL(calls[0]!.url).pathname).toBe("/-/whoami");
	});

	it("latestVersion returns dist-tags.latest of a scoped package", async () => {
		const { registry: cap, calls } = registry([{ body: { "dist-tags": { latest: "1.2.3" } } }]);
		expect(await cap.latestVersion("@theholocron/cli")).toBe("1.2.3");
		expect(calls[0]!.url).toBe("https://registry.npmjs.org/@theholocron%2Fcli");
	});

	it("latestVersion is undefined for a package the registry does not have", async () => {
		const { registry: cap } = registry([{ status: 404, body: { error: "Not found" } }]);
		expect(await cap.latestVersion("@theholocron/nope")).toBeUndefined();
	});

	it("lets a refused token throw", async () => {
		const { registry: cap } = registry([{ status: 401, body: {} }]);
		await expect(cap.whoami()).rejects.toThrow(/401/);
	});
});
