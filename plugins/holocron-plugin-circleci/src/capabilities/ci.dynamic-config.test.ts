import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createCircleciClient } from "../rest.js";
import { CircleciCi } from "./ci.js";

const target = { vcs: "circleci", owner: "org-id", repo: "project-id" };
const url = "https://circleci.com/api/v2/project/circleci/org-id/project-id/settings";

function made(responses: Parameters<typeof stubFetch>[0]) {
	const stub = stubFetch(responses);
	const client = createCircleciClient({ token: "t", fetch: stub.fetch });
	return { calls: stub.calls, ci: new CircleciCi(() => client, target) };
}

describe("CircleciCi dynamic configuration", () => {
	it.each([true, false])("reads the setting: %s", async (on) => {
		const { ci, calls } = made([{ body: { advanced: { setup_workflows: on } } }]);
		expect(await ci.getDynamicConfig()).toBe(on);
		expect(calls[0]!.url).toBe(url);
	});

	it("turns it on, sending that one field", async () => {
		const { ci, calls } = made([{ body: { advanced: { setup_workflows: true } } }]);
		await ci.enableDynamicConfig();
		expect(calls).toHaveLength(1);
		expect(calls[0]!.method).toBe("PATCH");
		expect(calls[0]!.url).toBe(url);
		expect(calls[0]!.body).toEqual({ advanced: { setup_workflows: true } });
	});

	it("is an error when CircleCI answers with it still off", async () => {
		const { ci } = made([{ body: { advanced: { setup_workflows: false } } }]);
		await expect(ci.enableDynamicConfig()).rejects.toThrow(/still off/);
	});
});
