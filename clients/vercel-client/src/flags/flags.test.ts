import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createVercelClient } from "../index.js";

function makeClient(responses: Parameters<typeof stubFetch>[0]) {
	const { fetch, calls } = stubFetch(responses);
	return { client: createVercelClient({ token: "t", fetch }), calls };
}

const outcome = (variantId: string) => ({ type: "variant", variantId });
const env = (variantId: string) => ({
	active: true,
	pausedOutcome: outcome("off"),
	rules: [{ id: "r1" }],
	fallthrough: outcome(variantId),
	revision: 4,
});
const flag = {
	id: "flag_1",
	slug: "new-checkout",
	kind: "boolean",
	state: "active",
	revision: 2,
	variants: [
		{ id: "off", value: false },
		{ id: "on", value: true },
	],
	environments: { production: env("off"), preview: env("on"), development: env("on") },
	typeName: "flag",
};

describe("flags.list", () => {
	it("GET /v2/.../feature-flags/flags, follows the cursor and leaves marketplace items out", async () => {
		const { client, calls } = makeClient([
			{ body: { data: [flag, { typeName: "marketplaceFlag", id: "m" }], pagination: { next: "c2" } } },
			{ body: { data: [{ ...flag, slug: "second" }], pagination: { next: null } } },
		]);
		const found = await client.flags.list("my app");
		expect(found.map((f) => f.slug)).toEqual(["new-checkout", "second"]);
		expect(calls[0]?.url).toContain("/v2/projects/my%20app/feature-flags/flags");
		expect(calls[0]?.url).toContain("state=active");
		expect(calls[1]?.url).toContain("cursor=c2");
	});

	it("asks for archived flags when told to, and a flag with no typeName is kept", async () => {
		const { client, calls } = makeClient([{ body: { data: [{ ...flag, typeName: undefined }] } }]);
		expect(await client.flags.list("p", "archived")).toHaveLength(1);
		expect(calls[0]?.url).toContain("state=archived");
	});
});

describe("flags.get", () => {
	it("GET one flag by key, encoded", async () => {
		const { client, calls } = makeClient([{ body: flag }]);
		const found = await client.flags.get("p", "new checkout");
		expect(found.slug).toBe("new-checkout");
		expect(calls[0]?.url).toContain("/v1/projects/p/feature-flags/flags/new%20checkout");
	});
});

describe("flags.create", () => {
	it("PUTs the flag with all three environments on the variant each starts with", async () => {
		const { client, calls } = makeClient([{ body: flag }]);
		await client.flags.create("p", {
			slug: "new-checkout",
			kind: "boolean",
			variants: flag.variants,
			description: "The rebuilt checkout",
			initial: { production: "off", preview: "on", development: "on" },
		});
		expect(calls[0]?.method).toBe("PUT");
		const body = calls[0]?.body as { environments: Record<string, unknown>; description: string };
		expect(Object.keys(body.environments)).toEqual(["production", "preview", "development"]);
		expect(body.environments.production).toEqual({
			active: true,
			pausedOutcome: outcome("off"),
			rules: [],
			fallthrough: outcome("off"),
		});
		expect(body.description).toBe("The rebuilt checkout");
	});

	it("sends no description when there is none", async () => {
		const { client, calls } = makeClient([{ body: flag }]);
		await client.flags.create("p", {
			slug: "k",
			kind: "boolean",
			variants: flag.variants,
			initial: { production: "off", preview: "off", development: "off" },
		});
		expect(calls[0]?.body).not.toHaveProperty("description");
	});
});

describe("flags.update", () => {
	it("PATCHes only the description and variants, never environments", async () => {
		const { client, calls } = makeClient([{ body: flag }, { body: flag }]);
		await client.flags.update("p", "k", { description: "d", variants: flag.variants });
		expect(calls[0]?.method).toBe("PATCH");
		expect(calls[0]?.body).toEqual({ description: "d", variants: flag.variants });
		await client.flags.update("p", "k", {});
		expect(calls[1]?.body).toEqual({});
		for (const c of calls) expect(c.body).not.toHaveProperty("environments");
	});
});

describe("flags.setFallthrough", () => {
	it("reads the flag, then PATCHes only that environment with its other settings and revision kept", async () => {
		const { client, calls } = makeClient([{ body: flag }, { body: flag }]);
		await client.flags.setFallthrough("p", "new-checkout", "production", "on");
		expect(calls.map((c) => c.method)).toEqual(["GET", "PATCH"]);
		expect(calls[1]?.body).toEqual({
			environments: {
				production: { ...env("off"), fallthrough: outcome("on") },
			},
		});
	});

	it("refuses an environment the flag does not have, and writes nothing", async () => {
		const { client, calls } = makeClient([{ body: flag }]);
		await expect(client.flags.setFallthrough("p", "k", "staging", "on")).rejects.toThrow(/no staging environment/);
		expect(calls).toHaveLength(1);
	});
});
