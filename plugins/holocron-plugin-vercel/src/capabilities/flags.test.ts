import { stubFetch } from "@theholocron/http-client/testing";
import { createVercelClient } from "@theholocron/vercel-client";
import { describe, expect, it } from "vitest";

import { VercelFlags } from "./flags.js";

function makeFlags(responses: Parameters<typeof stubFetch>[0], projects?: Record<string, string>) {
	const { fetch, calls } = stubFetch(responses);
	const client = createVercelClient({ token: "t", fetch });
	return { flags: new VercelFlags(() => client, projects ? { projects } : {}), calls };
}

const outcome = (variantId: string) => ({ type: "variant", variantId });
const env = (variantId: string, active = true) => ({
	active,
	pausedOutcome: outcome("false"),
	rules: [],
	fallthrough: outcome(variantId),
});
const flag = (over: Record<string, unknown> = {}) => ({
	id: "f1",
	slug: "new-checkout",
	kind: "boolean",
	state: "active",
	revision: 1,
	description: "The rebuilt checkout",
	variants: [
		{ id: "false", value: false },
		{ id: "true", value: true },
	],
	environments: { production: env("false"), preview: env("true"), development: env("true", false) },
	typeName: "flag",
	...over,
});
const page = (...items: unknown[]) => ({ body: { data: items, pagination: { next: null } } });

describe("VercelFlags", () => {
	it("is the flags capability with Vercel's three environments", () => {
		const { flags } = makeFlags([]);
		expect(flags.key).toBe("flags");
		expect(flags.providerName).toBe("vercel");
		expect(flags.environments()).toEqual(["production", "preview", "development"]);
	});

	it("lists active and archived flags with what each environment serves now", async () => {
		const { flags, calls } = makeFlags([
			page(flag()),
			page(flag({ slug: "old", state: "archived", description: undefined })),
		]);
		const found = await flags.listFlags("web");
		expect(calls.map((c) => c.url).join(" ")).toContain("/v2/projects/web/feature-flags/flags");
		expect(found).toHaveLength(2);
		const [live, old] = found;
		expect(live).toMatchObject({ key: "new-checkout", type: "boolean", values: [false, true], archived: false });
		// production serves its fallthrough (false); development is off, so it serves the paused outcome (false)
		expect(live?.current).toEqual({ production: false, preview: true, development: false });
		expect(old).toMatchObject({ key: "old", archived: true, description: "" });
	});

	it("leaves out an environment that serves a split or a rollout, and one naming no known variant", async () => {
		const { flags } = makeFlags([
			page(
				flag({
					environments: {
						production: { ...env("true"), fallthrough: { type: "split", weights: {} } },
						preview: { ...env("true"), fallthrough: outcome("missing") },
						development: env("true"),
					},
				})
			),
			page(),
		]);
		const [found] = await flags.listFlags("web");
		expect(found?.current).toEqual({ development: true });
	});

	it("uses the project an app is mapped to", async () => {
		const { flags, calls } = makeFlags([page(), page()], { web: "my-web-project" });
		await flags.listFlags("web");
		expect(calls[0]?.url).toContain("/projects/my-web-project/");
	});

	it("creates a flag with each environment on the variant its starting value names", async () => {
		const { flags, calls } = makeFlags([{ body: flag() }]);
		const made = await flags.createFlag("web", {
			key: "new-checkout",
			type: "boolean",
			values: [false, true],
			description: "The rebuilt checkout",
			initial: { production: false, preview: true, development: true },
		});
		expect(calls[0]?.method).toBe("PUT");
		const body = calls[0]?.body as { variants: unknown[]; environments: Record<string, { fallthrough: unknown }> };
		expect(body.variants).toEqual([
			{ id: "false", value: false },
			{ id: "true", value: true },
		]);
		expect(body.environments.production?.fallthrough).toEqual(outcome("false"));
		expect(body.environments.preview?.fallthrough).toEqual(outcome("true"));
		expect(made.key).toBe("new-checkout");
	});

	it("gives string, json and clashing values distinct variant ids", async () => {
		const { flags, calls } = makeFlags([{ body: flag() }]);
		await flags.createFlag("web", {
			key: "k",
			type: "json",
			values: [{ a: 1 }, { a: 2 }, "Hello World", "hello-world", "!!", "--Edge--"],
			initial: { production: { a: 1 }, preview: { a: 1 }, development: { a: 2 } },
		});
		const ids = (calls[0]?.body as { variants: Array<{ id: string }> }).variants.map((v) => v.id);
		expect(ids).toEqual(["json-0", "json-1", "hello-world", "hello-world-2", "value-4", "edge"]);
	});

	it("refuses a starting value that is not an allowed value, before sending anything", async () => {
		const { flags, calls } = makeFlags([]);
		await expect(
			flags.createFlag("web", {
				key: "k",
				type: "string",
				values: ["a"],
				initial: { production: "a", preview: "z", development: "a" },
			})
		).rejects.toThrow(/starting value of preview/);
		expect(calls).toHaveLength(0);
	});

	it("updates a description without reading or sending anything about environments", async () => {
		const { flags, calls } = makeFlags([{ body: flag({ description: "New words" }) }]);
		const changed = await flags.updateDefinition("web", "new-checkout", { description: "New words" });
		expect(calls).toHaveLength(1);
		expect(calls[0]?.method).toBe("PATCH");
		expect(calls[0]?.body).toEqual({ description: "New words" });
		expect(changed.description).toBe("New words");
	});

	it("adds a value keeping the existing variants and their ids", async () => {
		const held = flag({
			kind: "string",
			variants: [{ id: "control", value: "control", label: "Control" }],
			environments: { production: env("control"), preview: env("control"), development: env("control") },
		});
		const { flags, calls } = makeFlags([{ body: held }, { body: held }]);
		await flags.updateDefinition("web", "hero", { values: ["control", "short"] });
		expect(calls[1]?.body).toEqual({
			variants: [
				{ id: "control", value: "control", label: "Control" },
				{ id: "short", value: "short" },
			],
		});
		expect(calls[1]?.body).not.toHaveProperty("environments");
	});

	it("refuses to drop a variant an environment still names, and sends nothing", async () => {
		const held = flag({
			kind: "string",
			variants: [
				{ id: "a", value: "a" },
				{ id: "b", value: "b" },
			],
			environments: { production: env("a"), preview: env("b"), development: env("a") },
		});
		const { flags, calls } = makeFlags([{ body: held }]);
		await expect(flags.updateDefinition("web", "hero", { values: ["a"] })).rejects.toThrow(
			/variant b of hero is still used/
		);
		expect(calls).toHaveLength(1);
	});

	it("drops a variant nothing names", async () => {
		const held = flag({
			kind: "string",
			variants: [
				{ id: "a", value: "a" },
				{ id: "z", value: "z" },
			],
			environments: { production: env("a"), preview: env("a"), development: env("a") },
		});
		const { flags, calls } = makeFlags([{ body: held }, { body: held }]);
		await flags.updateDefinition("web", "hero", { values: ["a"] });
		expect(calls[1]?.body).toEqual({ variants: [{ id: "a", value: "a" }] });
	});

	it("sets one environment's value through its variant, and refuses a value that is not allowed", async () => {
		const { flags, calls } = makeFlags([{ body: flag() }, { body: flag() }, { body: flag() }, { body: flag() }]);
		await flags.setValue("web", "new-checkout", "production", true);
		const patch = calls.find((c) => c.method === "PATCH");
		expect(Object.keys((patch?.body as { environments: object }).environments)).toEqual(["production"]);
		expect(
			(patch?.body as { environments: { production: { fallthrough: unknown } } }).environments.production
				.fallthrough
		).toEqual(outcome("true"));
		await expect(flags.setValue("web", "new-checkout", "production", "yes")).rejects.toThrow(/not one of/);
	});

	it("counts the flags for whoami", async () => {
		const { flags } = makeFlags([page(flag(), flag({ slug: "b" }))]);
		expect(await flags.whoami("web")).toEqual({ ok: true, flags: 2 });
	});
});
