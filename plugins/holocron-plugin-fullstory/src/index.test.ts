import type { ProbeRow } from "@theholocron/cli";
import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { AUTH_HINT, createPlugin } from "./index.js";

const QUOTAS = { session_quota: { usage: "1", limit: "10" }, server_event_quota: {} };

describe("createPlugin", () => {
	it("returns a plugin with an analytics capability factory", () => {
		const plugin = createPlugin({ cliToken: "k" });
		expect(plugin.name).toBe("@theholocron/holocron-plugin-fullstory");
		expect(typeof plugin.capabilities.analytics).toBe("function");
	});

	it("capability has correct key and providerName", () => {
		const cap = createPlugin({ cliToken: "k" }).capabilities.analytics();
		expect(cap.key).toBe("analytics");
		expect(cap.providerName).toBe("fullstory");
	});

	it("builds the client once and resolves the token only when it is first used", async () => {
		const { fetch, calls } = stubFetch([{ body: QUOTAS }, { body: QUOTAS }]);
		const plugin = createPlugin({ cliToken: "na1.k", fetch });
		const cap = plugin.capabilities.analytics();
		expect(calls).toHaveLength(0);
		await cap.whoami?.();
		await cap.whoami?.();
		expect(calls.map((c) => c.headers.authorization)).toEqual(["Basic na1.k", "Basic na1.k"]);
	});

	it("names how to create a key in the hint", () => {
		expect(AUTH_HINT).toContain("holocron new token fullstory");
	});
});

describe("createPlugin: whoami", () => {
	it("reports who the key belongs to", async () => {
		const { fetch } = stubFetch([{ body: QUOTAS }]);
		const rows = await createPlugin({ cliToken: "na1.k", fetch }).whoami({ dryRun: false });
		expect(rows.find((r) => r.id === "fullstory:whoami:identity")).toMatchObject({ status: "ok" });
		expect(rows.some((r) => r.status === "fail")).toBe(false);
	});

	it("fails with how to set a token when there is none", async () => {
		const rows = await createPlugin({ env: {}, keyring: () => null }).whoami({ dryRun: false });
		expect(rows[0]).toMatchObject({ id: "fullstory:whoami:token", status: "fail" });
	});
});

describe("createPlugin: connection probe", () => {
	async function connection(options: Record<string, unknown>) {
		const rows: ProbeRow[] = [];
		const secrets: Array<string | undefined> = [];
		const plugin = createPlugin(options as never);
		await plugin.probes.connection.run({
			dryRun: false,
			say: (r) => void rows.push(r),
			secret: (v) => void secrets.push(v),
			write: async () => undefined,
			cleanup: () => {},
		});
		return { rows, secrets };
	}

	it("reaches api.fullstory.com, finds the key and asks FullStory about it", async () => {
		const urls: string[] = [];
		const { rows, secrets } = await connection({
			cliToken: "tok-123",
			fetch: (async (input: string | URL) => {
				urls.push(String(input));
				return new Response("{}", { status: 401 });
			}) as typeof fetch,
		});
		expect(urls[0]).toBe("https://api.fullstory.com");
		expect(rows.find((r) => r.label === "token")).toMatchObject({ status: "ok" });
		expect(rows.at(-1)?.label).toBe("accepted");
		expect(secrets).toEqual(["tok-123"]);
	});

	it("says there is no key when none is configured", async () => {
		const { rows } = await connection({
			env: {},
			keyring: () => null,
			fetch: (async () => new Response("{}", { status: 200 })) as typeof fetch,
		});
		expect(rows.find((r) => r.label === "token")).toMatchObject({ status: "fail" });
	});
});
