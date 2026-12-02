import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { ChannelType, createDiscordBotClient, createDiscordClient } from "../rest.js";
import { DiscordNotifications } from "./notifications.js";

const BASE = "https://discord.test/api/v10";
const WEBHOOK = "https://discord.com/api/webhooks/111/abc123";

function make(responses: Parameters<typeof stubFetch>[0]) {
	const { fetch, calls } = stubFetch(responses);
	const bot = createDiscordBotClient({ botToken: "bot-tok", baseUrl: BASE, fetch, maxRetries: 0 });
	const client = createDiscordClient({ baseUrl: BASE, fetch });
	return {
		notifs: new DiscordNotifications(
			client,
			{ guildId: "5000" },
			() => WEBHOOK,
			() => bot
		),
		calls,
	};
}

const channels = {
	body: [
		{ id: "2001", name: "alerts", type: ChannelType.Text },
		{ id: "2002", name: "prs", type: ChannelType.Forum },
	],
};
const edited = { body: { id: "1", channel_id: "2001", content: "x" } };
const msg = (id: string, embeds?: Array<{ type?: string }>, flags?: number) => ({
	id,
	channel_id: "2001",
	content: "secret text https://example.test/private",
	...(embeds ? { embeds } : {}),
	...(flags === undefined ? {} : { flags }),
});
const patches = (calls: ReturnType<typeof make>["calls"]) => calls.filter((c) => c.method === "PATCH");

describe("DiscordNotifications hideLinkPreviews", () => {
	it("sets Suppress Embeds on a message whose embed is a link preview, and on nothing else", async () => {
		const { notifs, calls } = make([
			channels,
			{
				body: [
					msg("9", [{ type: "link" }]),
					msg("8", [{ type: "article" }, { type: "image" }]),
					msg("7", [{ type: "link" }], 4),
					msg("6", [{ type: "rich" }]),
					msg("5", [{ type: "link" }, { type: "rich" }]),
					msg("4"),
					msg("3", []),
				],
			},
			edited,
			edited,
		]);
		const result = await notifs.hideLinkPreviews({ channel: "alerts" });
		expect(result).toEqual({
			read: 7,
			toHide: 2,
			hidden: 2,
			skipped: 2,
			failed: 0,
			left: 0,
			ids: ["9", "8"],
		});
		expect(patches(calls).map((c) => c.url)).toEqual([
			`${BASE}/channels/2001/messages/9`,
			`${BASE}/channels/2001/messages/8`,
		]);
		expect(patches(calls)[0]?.body).toEqual({ flags: 4, allowed_mentions: { parse: [] } });
	});

	it("never carries message text, an embed's URL or a token in its result", async () => {
		const { notifs } = make([channels, { body: [msg("9", [{ type: "link" }])] }, edited]);
		const text = JSON.stringify(await notifs.hideLinkPreviews({ channel: "alerts" }));
		expect(text).not.toMatch(/secret|example\.test|bot-tok/);
	});

	it("reads, counts and edits nothing on a dry run", async () => {
		const { notifs, calls } = make([
			channels,
			{ body: [msg("9", [{ type: "link" }]), msg("8", [{ type: "rich" }]), msg("7", [{ type: "gifv" }])] },
		]);
		expect(await notifs.hideLinkPreviews({ channel: "alerts", dryRun: true })).toEqual({
			read: 3,
			toHide: 2,
			hidden: 0,
			skipped: 1,
			failed: 0,
			left: 0,
			ids: ["9", "7"],
		});
		expect(patches(calls)).toHaveLength(0);
	});

	it("finds nothing to do the second time: what it hid is flagged", async () => {
		const { notifs, calls } = make([channels, { body: [msg("9", [{ type: "link" }], 4)] }]);
		expect(await notifs.hideLinkPreviews({ channel: "alerts" })).toMatchObject({ read: 1, toHide: 0, hidden: 0 });
		expect(patches(calls)).toHaveLength(0);
	});

	it("reads pages of 100 and no more than the limit", async () => {
		const page = (from: number, n: number) => ({
			body: Array.from({ length: n }, (_, i) => msg(String(from - i))),
		});
		const { notifs, calls } = make([channels, page(1000, 100), page(900, 100), page(800, 50)]);
		const result = await notifs.hideLinkPreviews({ channel: "alerts", limit: 250 });
		expect(result.read).toBe(250);
		const reads = calls.filter((c) => c.url.includes("/messages?"));
		expect(reads.map((c) => c.url)).toEqual([
			`${BASE}/channels/2001/messages?limit=100`,
			`${BASE}/channels/2001/messages?limit=100&before=901`,
			`${BASE}/channels/2001/messages?limit=50&before=801`,
		]);
	});

	it("defaults to 200 messages and caps the limit at 1,000", async () => {
		const full = (from: number) => ({ body: Array.from({ length: 100 }, (_, i) => msg(String(from - i))) });
		const some = make([channels, full(9000), full(8900), { body: [] }]);
		expect((await some.notifs.hideLinkPreviews({ channel: "alerts" })).read).toBe(200);
		expect(some.calls.filter((c) => c.url.includes("/messages?"))).toHaveLength(2);
		const pages = Array.from({ length: 10 }, (_, n) => full(90000 - n * 100));
		const big = make([channels, ...pages, { body: [] }]);
		expect((await big.notifs.hideLinkPreviews({ channel: "alerts", limit: 99999 })).read).toBe(1000);
		expect(big.calls.filter((c) => c.url.includes("/messages?"))).toHaveLength(10);
	});

	it("stops at a short page: that is the start of the channel", async () => {
		const { notifs, calls } = make([channels, { body: [msg("9")] }]);
		await notifs.hideLinkPreviews({ channel: "alerts", limit: 500 });
		expect(calls).toHaveLength(2);
	});

	it("lists at most 25 ids and counts the rest", async () => {
		const many = Array.from({ length: 30 }, (_, i) => msg(String(100 - i), [{ type: "link" }]));
		const { notifs } = make([channels, { body: many }, ...many.map(() => edited)]);
		const result = await notifs.hideLinkPreviews({ channel: "alerts", limit: 30 });
		expect(result).toMatchObject({ toHide: 30, hidden: 30 });
		expect(result.ids).toHaveLength(25);
	});

	it("stops the channel on a 403, naming Manage Messages and an invite link that carries it", async () => {
		const { notifs, calls } = make([
			channels,
			{ body: [msg("9", [{ type: "link" }]), msg("8", [{ type: "link" }]), msg("7", [{ type: "link" }])] },
			{ status: 403, body: { message: "Missing Permissions", code: 50013 } },
			{ body: { id: "42" } },
		]);
		const result = await notifs.hideLinkPreviews({ channel: "alerts" });
		expect(result).toMatchObject({ stopped: "forbidden", hidden: 0, failed: 1, left: 2 });
		expect(result.problem).toMatch(/lacks Manage Messages in #alerts/);
		const permissions = Number(
			new URL(/https:\/\/discord\.com\/oauth2\/authorize\?\S+/.exec(result.problem ?? "")![0]).searchParams.get(
				"permissions"
			)
		);
		expect(permissions & (1 << 13)).toBe(1 << 13);
		expect(patches(calls)).toHaveLength(1);
	});

	it("still names Manage Messages when the invite link cannot be built", async () => {
		const { notifs } = make([
			channels,
			{ body: [msg("9", [{ type: "link" }])] },
			{ status: 403, body: { message: "Missing Permissions", code: 50013 } },
			{ status: 500, body: { message: "down" } },
		]);
		const result = await notifs.hideLinkPreviews({ channel: "alerts" });
		expect(result.problem).toMatch(
			/lacks Manage Messages in #alerts, .*Re-invite it with that permission, or check/
		);
	});

	it("reports a 403 that is about access, not permissions, with Discord's own words", async () => {
		const { notifs } = make([
			channels,
			{ body: [msg("9", [{ type: "link" }])] },
			{ status: 403, body: { message: "Missing Access", code: 50001 } },
		]);
		const result = await notifs.hideLinkPreviews({ channel: "alerts" });
		expect(result).toMatchObject({ stopped: "forbidden", failed: 1, left: 0 });
		expect(result.problem).toMatch(/Discord refused the edit in #alerts: .*Missing Access/);
	});

	it("stops the channel on a 429 and says how many were left", async () => {
		const { notifs, calls } = make([
			channels,
			{ body: [msg("9", [{ type: "link" }]), msg("8", [{ type: "link" }]), msg("7", [{ type: "link" }])] },
			edited,
			{ status: 429, body: { message: "You are being rate limited.", retry_after: 600 } },
		]);
		const result = await notifs.hideLinkPreviews({ channel: "alerts" });
		expect(result).toMatchObject({ stopped: "rate-limited", hidden: 1, failed: 0, left: 2, ids: ["9"] });
		expect(result.problem).toMatch(/slow down/);
		expect(patches(calls)).toHaveLength(2);
	});

	it("counts another failure, keeps its reason and goes on with the rest", async () => {
		const { notifs } = make([
			channels,
			{ body: [msg("9", [{ type: "link" }]), msg("8", [{ type: "link" }]), msg("7", [{ type: "link" }])] },
			{ status: 404, body: { message: "Unknown Message" } },
			edited,
			{ status: 500, body: { message: "boom" } },
		]);
		const result = await notifs.hideLinkPreviews({ channel: "alerts" });
		expect(result).toMatchObject({ hidden: 1, failed: 2, left: 0, ids: ["8"] });
		expect(result.stopped).toBeUndefined();
		expect(result.problem).toMatch(/could not hide the preview of message 9: .*404/);
	});

	it("throws for a channel that is not a text channel of the server", async () => {
		await expect(make([channels]).notifs.hideLinkPreviews({ channel: "prs" })).rejects.toThrow(
			/link-preview cleanups name the channel `prs`/
		);
		await expect(make([channels]).notifs.hideLinkPreviews({ channel: "nope" })).rejects.toThrow(/`nope`/);
	});
});
