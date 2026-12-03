import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { AuthError, createPlugin, TurboCache } from "./index.js";

describe("createPlugin", () => {
	it("wires the cache capability", () => {
		const plugin = createPlugin({ cliToken: "v-tok", env: {} });
		expect(plugin.name).toBe("@theholocron/holocron-plugin-turbo");
		const cap = plugin.capabilities.cache();
		expect(cap).toBeInstanceOf(TurboCache);
		expect(cap.key).toBe("cache");
		expect(cap.providerName).toBe("turbo");
	});

	it("defers the missing-token AuthError to the first call", async () => {
		const cache = createPlugin({ env: { HOLOCRON_TURBO_TEAM: "acme" }, keyring: () => null }).capabilities.cache();
		await expect(cache.checkToken()).rejects.toBeInstanceOf(AuthError);
	});

	it("takes the team from HOLOCRON_TURBO_TEAM, then TURBO_TEAM, and the option wins", async () => {
		const urls: string[] = [];
		const run = async (opts: Record<string, unknown>) => {
			const { fetch, calls } = stubFetch([{ body: { status: "enabled" } }]);
			await createPlugin({ cliToken: "v-tok", fetch, ...opts } as never)
				.capabilities.cache()
				.checkToken();
			urls.push(calls[0]!.url);
		};
		await run({ env: { HOLOCRON_TURBO_TEAM: "a", TURBO_TEAM: "b" } });
		await run({ env: { TURBO_TEAM: "b" } });
		await run({ env: { TURBO_TEAM: "b" }, team: "c" });
		expect(urls.map((u) => new URL(u).searchParams.get("slug"))).toEqual(["a", "b", "c"]);
	});

	it("passes baseUrl through", async () => {
		const { fetch, calls } = stubFetch([{ body: { status: "enabled" } }]);
		await createPlugin({ cliToken: "v", team: "acme", baseUrl: "https://t.test.invalid", fetch })
			.capabilities.cache()
			.checkToken();
		expect(calls[0]?.url).toContain("https://t.test.invalid");
	});
});

describe("whoami", () => {
	const run = (opts: Record<string, unknown>, responses: Parameters<typeof stubFetch>[0]) => {
		const { fetch, calls } = stubFetch(responses);
		const rows = createPlugin({ cliToken: "v-tok", fetch, env: {}, ...opts } as never).whoami({ dryRun: false });
		return { rows, calls };
	};

	it("says the team and that the cache answers, then the rotation from the token's lifetime", async () => {
		const { rows, calls } = run({ team: "acme" }, [
			{ body: { status: "enabled" } },
			{ body: { token: { createdAt: Date.now(), expiresAt: Date.now() + 60 * 86_400_000 } } },
		]);
		const out = await rows;
		expect(out[0]).toMatchObject({
			id: "turbo:whoami:identity",
			status: "ok",
			detail: "team acme: remote cache enabled",
		});
		expect(out.map((r) => r.id)).toContain("turbo:whoami:permissions");
		expect(JSON.stringify(out)).not.toContain("v-tok");
		expect(calls.map((c) => new URL(c.url).pathname)).toEqual(["/v8/artifacts/status", "/v5/user/tokens/current"]);
	});

	it("fails naming HOLOCRON_TURBO_TEAM when there is no team", async () => {
		const out = await run({}, []).rows;
		expect(out).toHaveLength(1);
		expect(out[0]).toMatchObject({ id: "turbo:whoami:identity", status: "fail" });
		expect(JSON.stringify(out)).toContain("HOLOCRON_TURBO_TEAM");
	});

	it("fails when Vercel refuses the token", async () => {
		const out = await run({ team: "acme" }, [{ status: 401, body: {} }]).rows;
		expect(out[0]).toMatchObject({ status: "fail" });
		expect(JSON.stringify(out)).toContain("refused the token");
	});

	it("says it does not expose the lifetime when the token cannot read itself", async () => {
		const out = await run({ team: "acme" }, [{ body: { status: "enabled" } }, { status: 403, body: {} }]).rows;
		expect(out[0]).toMatchObject({ status: "ok" });
		expect(out.some((r) => /expos/.test(String(r.detail)))).toBe(true);
	});

	it("is a failing token row when none is set", async () => {
		const out = await createPlugin({ env: {}, keyring: () => null, team: "acme" } as never).whoami({
			dryRun: false,
		});
		expect(out).toEqual([expect.objectContaining({ id: "turbo:whoami:token", status: "fail" })]);
	});
});
