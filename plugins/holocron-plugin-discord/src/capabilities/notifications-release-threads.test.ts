import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { AuthError } from "../auth.js";
import { ChannelType, createDiscordBotClient, createDiscordClient, MessageFlag } from "../rest.js";
import { DiscordNotifications, type DiscordNotificationsOptions } from "./notifications.js";

const BASE = "https://discord.test/api/v10";
const WEBHOOK = "https://discord.com/api/webhooks/111/abc123";

function make(responses: Parameters<typeof stubFetch>[0], opts: DiscordNotificationsOptions = { guildId: "5000" }) {
	const { fetch, calls } = stubFetch(responses);
	const bot = createDiscordBotClient({ botToken: "bot-tok", baseUrl: BASE, fetch });
	const client = createDiscordClient({ baseUrl: BASE, fetch });
	return {
		notifs: new DiscordNotifications(
			client,
			opts,
			() => WEBHOOK,
			() => bot
		),
		calls,
	};
}

/** Like `make`, but the default webhook is missing, as on a machine that holds none: resolving it throws. */
function makeWithoutWebhook(
	responses: Parameters<typeof stubFetch>[0],
	opts: DiscordNotificationsOptions = { guildId: "5000" },
	missing: () => never = () => {
		throw new AuthError("no Discord webhook URL found");
	}
) {
	const { fetch, calls } = stubFetch(responses);
	const bot = createDiscordBotClient({ botToken: "bot-tok", baseUrl: BASE, fetch });
	const client = createDiscordClient({ baseUrl: BASE, fetch });
	return {
		notifs: new DiscordNotifications(client, opts, missing, () => bot),
		calls,
	};
}

const text = (id: string, name: string) => ({ id, name, type: ChannelType.Text });
const channels = { body: [text("2001", "releases"), text("2002", "alerts")] };
const msg = (id: string, content: string, thread?: { id: string }) => ({
	id,
	channel_id: "2001",
	content,
	...(thread ? { thread } : {}),
});

describe("DiscordNotifications release threads", () => {
	it("sendWithId posts through the alias webhook with wait=true and returns the ids", async () => {
		const { notifs, calls } = make([{ body: { id: "88", channel_id: "2001" } }], {
			webhooks: { releases: WEBHOOK },
		});
		expect(await notifs.sendWithId("releases", "Release v1")).toEqual({ id: "88", channelId: "2001" });
		expect(calls[0]?.url).toBe(`${BASE}/webhooks/111/abc123?wait=true`);
		expect(calls[0]?.body).toMatchObject({ content: "Release v1" });
	});

	it("sendWithId leaves the suppress-embeds flag off through a webhook when asked", async () => {
		const { notifs, calls } = make([{ body: { id: "88", channel_id: "2001" } }], {
			webhooks: { releases: WEBHOOK },
		});
		await notifs.sendWithId("releases", "Release v1", { suppressEmbeds: false });
		expect(calls[0]?.body).toMatchObject({ flags: 0 });
	});

	it("sendWithId leaves the suppress-embeds flag off as the bot when asked", async () => {
		const { notifs, calls } = makeWithoutWebhook([channels, { body: { id: "77", channel_id: "2001" } }]);
		await notifs.sendWithId("releases", "Release v1", { suppressEmbeds: false });
		expect(calls[1]?.body).toMatchObject({ flags: 0 });
	});

	it("sendWithId falls back to the default channel when none is named", async () => {
		const { notifs, calls } = make([{ body: { id: "1", channel_id: "2" } }], { defaultChannel: WEBHOOK });
		await notifs.sendWithId("", "x");
		expect(calls[0]?.url).toContain("/webhooks/111/abc123");
	});

	it("sendWithId with no channel and no defaultChannel posts through the provider's default webhook", async () => {
		const { notifs, calls } = make([{ body: { id: "1", channel_id: "2" } }]);
		expect(await notifs.sendWithId("", "x")).toEqual({ id: "1", channelId: "2" });
		expect(calls[0]?.url).toContain("/webhooks/111/abc123");
	});

	it("findMessage reads the channel with the bot and returns the thread of the marked message", async () => {
		const { notifs, calls } = make([
			channels,
			{ body: [msg("9", "other"), msg("8", "Release v1 release:v1", { id: "900" }), msg("7", "release:v1")] },
		]);
		expect(await notifs.findMessage("releases", "release:v1")).toEqual({
			id: "8",
			channelId: "2001",
			threadId: "900",
		});
		expect(calls[1]?.url).toBe(`${BASE}/channels/2001/messages?limit=100`);
	});

	it("findMessage has no threadId for a message without a thread, and no result for no match", async () => {
		const one = make([channels, { body: [msg("8", "marker")] }]);
		expect(await one.notifs.findMessage("releases", "marker")).toEqual({ id: "8", channelId: "2001" });
		const none = make([channels, { body: [msg("9", "x")] }]);
		expect(await none.notifs.findMessage("releases", "marker")).toBeUndefined();
	});

	it("sendWithId posts as the bot in the layout's channel when no webhook can be found for it", async () => {
		const { notifs, calls } = makeWithoutWebhook([channels, { body: { id: "77", channel_id: "2001" } }]);
		expect(await notifs.sendWithId("releases", "Release v1\n-# release [v1]")).toEqual({
			id: "77",
			channelId: "2001",
		});
		expect(calls[1]).toMatchObject({ url: `${BASE}/channels/2001/messages`, method: "POST" });
		expect(calls[1]?.body).toMatchObject({
			content: "Release v1\n-# release [v1]",
			flags: MessageFlag.SuppressEmbeds,
		});
		expect(calls.some((c) => c.url.includes("/webhooks/"))).toBe(false);
	});

	it("sendWithId still uses a configured alias webhook when the default webhook is missing", async () => {
		const { notifs, calls } = makeWithoutWebhook([{ body: { id: "88", channel_id: "2001" } }], {
			guildId: "5000",
			webhooks: { releases: WEBHOOK },
		});
		expect(await notifs.sendWithId("releases", "Release v1")).toEqual({ id: "88", channelId: "2001" });
		expect(calls[0]?.url).toBe(`${BASE}/webhooks/111/abc123?wait=true`);
		expect(calls).toHaveLength(1);
	});

	it("sendWithId does not swallow an error that is not a missing webhook", async () => {
		const { notifs, calls } = makeWithoutWebhook([], undefined, () => {
			throw new Error("the credentials provider is down");
		});
		await expect(notifs.sendWithId("releases", "x")).rejects.toThrow("the credentials provider is down");
		expect(calls).toEqual([]);
	});

	it("sendWithId with no channel at all and no webhook says the webhook is missing", async () => {
		const { notifs, calls } = makeWithoutWebhook([]);
		await expect(notifs.sendWithId("", "x")).rejects.toBeInstanceOf(AuthError);
		expect(calls).toEqual([]);
	});

	it("sendWithId refuses a message Discord would reject, instead of cutting its marker line off", async () => {
		const { notifs, calls } = makeWithoutWebhook([]);
		await expect(notifs.sendWithId("releases", "x".repeat(2001))).rejects.toThrow(/2001 characters/);
		expect(calls).toEqual([]);
	});

	it("sendWithId names a channel the server lacks when it has to post as the bot", async () => {
		const { notifs } = makeWithoutWebhook([channels]);
		await expect(notifs.sendWithId("nope", "x")).rejects.toThrow(/`nope`/);
	});

	it("findMessage pages back through the channel until it finds the marker", async () => {
		const full = Array.from({ length: 100 }, (_, i) => msg(String(1000 - i), "chatter"));
		const { notifs, calls } = make([channels, { body: full }, { body: [msg("800", "release:v1")] }]);
		expect(await notifs.findMessage("releases", "release:v1")).toEqual({ id: "800", channelId: "2001" });
		expect(calls[1]?.url).toBe(`${BASE}/channels/2001/messages?limit=100`);
		expect(calls[2]?.url).toBe(`${BASE}/channels/2001/messages?limit=100&before=901`);
	});

	it("postToThread suppresses embeds on every message, so a thread of links shows no preview cards", async () => {
		const lines = Array.from(
			{ length: 60 },
			(_, i) => `- [@theholocron/p-${i} 5.0.0](https://www.npmjs.com/package/@theholocron/p-${i}/v/5.0.0)`
		);
		const { notifs, calls } = make(
			Array.from({ length: 10 }, () => ({ body: { id: "1", channel_id: "900", content: "" } }))
		);
		await notifs.postToThread("900", lines);
		expect(calls.length).toBeGreaterThan(1);
		expect(calls.every((c) => (c.body as { flags: number }).flags === MessageFlag.SuppressEmbeds)).toBe(true);
		expect(
			calls
				.map((c) => (c.body as { content: string }).content)
				.join("\n")
				.split("\n")
		).toEqual(lines);
	});

	it("findMessage stops at the cap of 10 pages and says it found nothing", async () => {
		const page = (n: number) => ({
			body: Array.from({ length: 100 }, (_, i) => msg(String(100000 - n * 100 - i), "chatter")),
		});
		const { notifs, calls } = make([channels, ...Array.from({ length: 10 }, (_, n) => page(n))]);
		expect(await notifs.findMessage("releases", "release:v1")).toBeUndefined();
		expect(calls).toHaveLength(11);
	});

	it("findMessage stops at a page shorter than 100: that is the start of the channel", async () => {
		const { notifs, calls } = make([channels, { body: [msg("5", "chatter")] }]);
		expect(await notifs.findMessage("releases", "release:v1")).toBeUndefined();
		expect(calls).toHaveLength(2);
	});

	it("findMessage names a channel the server lacks", async () => {
		const { notifs } = make([channels]);
		await expect(notifs.findMessage("nope", "m")).rejects.toThrow(/`nope`/);
	});

	it("startThread uses the bot on the message and shortens the name to 100 characters", async () => {
		const { notifs, calls } = make([{ body: { id: "900", name: "n", parent_id: "2001" } }]);
		expect(await notifs.startThread({ id: "8", channelId: "2001" }, "r".repeat(150))).toEqual({ id: "900" });
		expect(calls[0]).toMatchObject({ url: `${BASE}/channels/2001/messages/8/threads`, method: "POST" });
		expect((calls[0]?.body as { name: string }).name).toHaveLength(100);
	});

	it("startThread says the bot needs Create Public Threads on a 403", async () => {
		const { notifs } = make([{ status: 403 }]);
		await expect(notifs.startThread({ id: "8", channelId: "2001" }, "r")).rejects.toThrow(/Create Public Threads/);
	});

	it("postToThread posts chunks under 2000 characters without splitting a line", async () => {
		const lines = Array.from({ length: 120 }, (_, i) => `@theholocron/package-${i} 5.0.0-alpha.${i}`);
		const { notifs, calls } = make(
			Array.from({ length: 10 }, () => ({ body: { id: "1", channel_id: "900", content: "" } }))
		);
		await notifs.postToThread("900", lines);
		expect(calls.length).toBeGreaterThan(1);
		const sent = calls.map((c) => (c.body as { content: string }).content);
		expect(sent.every((c) => c.length <= 2000)).toBe(true);
		expect(sent.join("\n").split("\n")).toEqual(lines);
		expect(calls[0]?.url).toBe(`${BASE}/channels/900/messages`);
	});

	it("inspect reads the bot's thread permissions in the releases text channel", async () => {
		const { notifs } = make([
			{ body: [{ ...text("2001", "releases"), permission_overwrites: [] }] },
			{ body: { id: "77", username: "holonet" } },
			{ body: { id: "5000", name: "The Holocron", owner_id: "77" } },
		]);
		const found = await notifs.inspect({ categories: [{ name: "BUILD", channels: [{ name: "releases" }] }] });
		expect(found.channels.find((c) => c.name === "releases")?.botThreads).toEqual({ post: true, manage: true });
	});

	it("readThread returns the contents oldest first", async () => {
		const { notifs } = make([{ body: [msg("3", "c"), msg("2", "b"), msg("1", "a")] }]);
		expect(await notifs.readThread("900")).toEqual(["a", "b", "c"]);
	});
});
