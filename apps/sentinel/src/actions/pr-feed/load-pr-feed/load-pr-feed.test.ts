import type { GitHubClient } from "@theholocron/github-client";
import { describe, expect, it, vi } from "vitest";

import type { RoleNotifications } from "../../role-sync/index.js";
import { loadPrFeed, PR_FEED_TTL_MS } from "./load-pr-feed.js";
import type { PrFeedEnv, PrFeedFactories } from "./load-pr-feed.type.js";

const CLIENT = {} as GitHubClient;
const ENV: PrFeedEnv = { SENTINEL_REPO: "acme/holocron", HOLOCRON_DISCORD_BOT_TOKEN: "bot" };
const LAYOUT = { categories: [{ name: "Dev", channels: [{ name: "prs", kind: "forum", feeds: { prs: true } }] }] };

function factories(providers: unknown, layout: unknown = LAYOUT, status = "valid"): PrFeedFactories {
	return {
		validateConfig: vi.fn(async () =>
			status === "valid"
				? { status: "valid" as const, filepath: "holocron.config.ts", config: { providers } as never }
				: ({ status } as never)
		),
		createNotifications: vi.fn(() => ({ layout }) as unknown as RoleNotifications),
	};
}

const DISCORD = { notifications: ["discord", { guildId: "1" }] };
const load = (env: PrFeedEnv, f: PrFeedFactories, org = "acme") =>
	loadPrFeed({ client: CLIENT, env, org, factories: f, cache: new Map() });

describe("loadPrFeed", () => {
	it("builds the provider from the configured repo and finds the forum", async () => {
		const f = factories(DISCORD);
		const result = await load(ENV, f);
		expect(result).toMatchObject({ ok: true, channel: { name: "prs", excludeRepos: [], excludeAuthors: [] } });
		expect(f.validateConfig).toHaveBeenCalledWith({ client: CLIENT, repo: "acme/holocron" });
		expect(f.createNotifications).toHaveBeenCalledWith({ guildId: "1" }, "bot");
	});

	it("is off, saying which setting is missing", async () => {
		const f = factories(DISCORD);
		expect(await load({ ...ENV, SENTINEL_REPO: undefined }, f)).toMatchObject({
			ok: false,
			reason: expect.stringContaining("SENTINEL_REPO"),
		});
		expect(await load({ ...ENV, HOLOCRON_DISCORD_BOT_TOKEN: undefined }, f)).toMatchObject({
			ok: false,
			reason: expect.stringContaining("HOLOCRON_DISCORD_BOT_TOKEN"),
		});
		expect(f.validateConfig).not.toHaveBeenCalled();
	});

	it("uses the real providers unless given others, and is off without the settings", async () => {
		expect(await loadPrFeed({ client: CLIENT, env: {}, org: "acme" })).toMatchObject({ ok: false });
	});

	it("does nothing for another organisation", async () => {
		const f = factories(DISCORD);
		expect(await load(ENV, f, "other")).toMatchObject({
			ok: false,
			reason: expect.stringContaining("not for the other"),
		});
		expect(f.validateConfig).not.toHaveBeenCalled();
	});

	it("says so when the config does not load, has no discord provider or has no feed forum", async () => {
		expect(await load(ENV, factories(DISCORD, LAYOUT, "no-config"))).toEqual({
			ok: false,
			reason: "acme/holocron has no usable holocron config (no-config)",
		});
		expect(await load(ENV, factories({}))).toMatchObject({
			ok: false,
			reason: expect.stringMatching(/no notifications/),
		});
		expect(await load(ENV, factories(DISCORD, {}))).toEqual({
			ok: false,
			reason: "acme/holocron's layout has no forum with feeds.prs",
		});
	});

	describe("reuse", () => {
		const again = (
			f: PrFeedFactories,
			cache: NonNullable<Parameters<typeof loadPrFeed>[0]["cache"]>,
			now: number,
			env = ENV
		) => loadPrFeed({ client: CLIENT, env, org: "acme", factories: f, cache, now });

		it("builds the provider once for deliveries inside the TTL, also when they arrive together", async () => {
			const f = factories(DISCORD);
			const cache = new Map();
			const [a, b] = await Promise.all([again(f, cache, 1000), again(f, cache, 1001)]);
			const c = await again(f, cache, 1000 + PR_FEED_TTL_MS - 1);
			expect(a).toBe(b);
			expect(c).toBe(a);
			expect(f.createNotifications).toHaveBeenCalledTimes(1);
			expect(f.validateConfig).toHaveBeenCalledTimes(1);
		});

		it("builds it again after the TTL, or for another token", async () => {
			const f = factories(DISCORD);
			const cache = new Map();
			await again(f, cache, 1000);
			await again(f, cache, 1000 + PR_FEED_TTL_MS);
			await again(f, cache, 1000 + PR_FEED_TTL_MS, { ...ENV, HOLOCRON_DISCORD_BOT_TOKEN: "rotated" });
			expect(f.createNotifications).toHaveBeenCalledTimes(3);
		});

		it("does not keep a feed that is off, or a load that fails", async () => {
			const off = factories(DISCORD, LAYOUT, "invalid");
			const cache = new Map();
			await again(off, cache, 1000);
			await again(off, cache, 1001);
			expect(off.validateConfig).toHaveBeenCalledTimes(2);

			const failing = factories(DISCORD);
			(failing.validateConfig as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error("boom"));
			await expect(again(failing, cache, 1002)).rejects.toThrow("boom");
			await Promise.resolve();
			expect((await again(failing, cache, 1003)).ok).toBe(true);
		});

		it("keeps a newer load when an older one that fails ends after it", async () => {
			const f = factories(DISCORD);
			const cache = new Map();
			let fail: (e: Error) => void = () => undefined;
			(f.validateConfig as ReturnType<typeof vi.fn>).mockImplementationOnce(
				() => new Promise((_, reject) => (fail = reject))
			);
			const first = again(f, cache, 1000);
			const settled = first.catch(() => undefined);
			cache.clear();
			const second = await again(f, cache, 1001);
			fail(new Error("late"));
			await settled;
			expect(await again(f, cache, 1002)).toBe(second);
		});
	});
});
