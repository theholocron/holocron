import { AuthError, ElevationRequiredError, type NotificationsChannelLayout, ProviderApiError } from "@theholocron/cli";
import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { ChannelType, createDiscordBotClient, createDiscordClient, permissions } from "../rest.js";
import { DiscordNotifications, type DiscordNotificationsOptions } from "./notifications.js";

const BASE = "https://discord.test/api/v10";
const WEBHOOK = "https://discord.com/api/webhooks/111/abc123";
const ID = "111";
const TOKEN = "abc123";

function makeNotifs(
	responses: Parameters<typeof stubFetch>[0],
	opts: ConstructorParameters<typeof DiscordNotifications>[1] = {},
	defaultWebhookUrl: () => string = () => {
		throw new AuthError("no Discord webhook URL found");
	}
) {
	const { fetch, calls } = stubFetch(responses);
	const client = createDiscordClient({ baseUrl: BASE, fetch });
	return { notifs: new DiscordNotifications(client, opts, defaultWebhookUrl), calls };
}

describe("DiscordNotifications.send — raw webhook URL", () => {
	it("executes the webhook with the message", async () => {
		const { notifs, calls } = makeNotifs([{ status: 204 }]);
		await notifs.send(WEBHOOK, "hello");
		expect(calls[0]?.url).toBe(`${BASE}/webhooks/${ID}/${TOKEN}`);
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.body).toMatchObject({ content: "hello" });
	});

	it("throws ProviderApiError on non-2xx", async () => {
		const { notifs } = makeNotifs([{ status: 400, body: { message: "bad request" } }]);
		await expect(notifs.send(WEBHOOK, "msg")).rejects.toBeInstanceOf(ProviderApiError);
	});
});

describe("DiscordNotifications.send — alias", () => {
	it("resolves a named alias to its webhook URL", async () => {
		const { notifs, calls } = makeNotifs([{ status: 204 }], {
			webhooks: { deploys: WEBHOOK },
		});
		await notifs.send("deploys", "deployed");
		expect(calls[0]?.url).toContain(`/webhooks/${ID}/${TOKEN}`);
	});
});

describe("DiscordNotifications.send — defaultChannel", () => {
	it("falls back to defaultChannel when channel is empty", async () => {
		const { notifs, calls } = makeNotifs([{ status: 204 }], { defaultChannel: WEBHOOK });
		await notifs.send("", "hello");
		expect(calls[0]?.url).toContain(`/webhooks/${ID}/${TOKEN}`);
	});

	it("defers the missing-webhook AuthError to send() when nothing resolves the channel", async () => {
		const { notifs } = makeNotifs([]);
		await expect(notifs.send("unknown-alias", "msg")).rejects.toBeInstanceOf(AuthError);
	});

	it("falls back to the resolved webhook URL when no channel and no defaultChannel", async () => {
		const { notifs, calls } = makeNotifs([{ status: 204 }], {}, () => WEBHOOK);
		await notifs.send("", "hello");
		expect(calls[0]?.url).toContain(`/webhooks/${ID}/${TOKEN}`);
	});

	// The two tests below pass a non-empty, unmapped `channel` to `send()` —
	// that's required to reach resolve()'s own inner `defaultChannel`
	// re-check at all: send()'s own `channel || this.opts.defaultChannel || ""`
	// already substitutes defaultChannel at the call site whenever `channel`
	// itself is falsy, which would make resolve() short-circuit via the
	// alias/raw-URL checks above and never exercise this inner fallback.
	it("resolves resolve()'s inner defaultChannel fallback through the webhooks alias map", async () => {
		const { notifs, calls } = makeNotifs([{ status: 204 }], {
			webhooks: { ops: WEBHOOK },
			defaultChannel: "ops",
		});
		await notifs.send("totally-unmapped-channel", "hello");
		expect(calls[0]?.url).toContain(`/webhooks/${ID}/${TOKEN}`);
	});

	it("falls through resolve()'s inner defaultChannel fallback to the raw value when it is not itself an alias", async () => {
		const { notifs, calls } = makeNotifs([{ status: 204 }], { defaultChannel: WEBHOOK });
		await notifs.send("totally-unmapped-channel", "hello");
		expect(calls[0]?.url).toContain(`/webhooks/${ID}/${TOKEN}`);
	});
});

// ── provisioning ───────────────────────────────────────────────────────

const GUILD = "1303969001822486568";

function makeProvisioner(
	responses: Parameters<typeof stubFetch>[0],
	opts: DiscordNotificationsOptions = { guildId: GUILD }
) {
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

const text = (id: string, name: string, parent_id?: string) => ({ id, name, type: ChannelType.Text, parent_id });
const OPEN = { view: "everyone", post: "everyone" } as const;
const category = (id: string, name: string) => ({ id, name, type: ChannelType.Category });

describe("DiscordNotifications.layout", () => {
	it("carries the declared layout from the provider options", () => {
		const layout = { roles: [{ name: "gatekeepers" }] };
		const notifs = new DiscordNotifications(
			createDiscordClient({ baseUrl: BASE }),
			{ guildId: GUILD, layout },
			() => WEBHOOK
		);
		expect(notifs.layout).toBe(layout);
	});
});

describe("DiscordNotifications provisioning without a server id", () => {
	it("fails with a message that names the option to set", async () => {
		const { notifs } = makeProvisioner([{ body: [] }], {});
		await expect(notifs.ensureCategory("ALERTS")).rejects.toThrow(/guildId/);
	});

	it("refuses when no bot client is configured", async () => {
		const notifs = new DiscordNotifications(
			createDiscordClient({ baseUrl: BASE }),
			{ guildId: GUILD },
			() => WEBHOOK
		);
		await expect(notifs.ensureCategory("ALERTS")).rejects.toThrow(/no Discord bot client/);
	});
});

describe("DiscordNotifications.ensureCategory", () => {
	it("returns the existing category without creating one (case-insensitive)", async () => {
		const { notifs, calls } = makeProvisioner([{ body: [category("1001", "Alerts")] }]);
		expect(await notifs.ensureCategory("ALERTS")).toEqual({ id: "1001", created: false });
		expect(calls).toHaveLength(1);
	});

	it("creates a category when none matches", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [text("2001", "alerts")] },
			{ body: category("1002", "ALERTS") },
		]);
		expect(await notifs.ensureCategory("ALERTS")).toEqual({ id: "1002", created: true });
		expect(calls[1]).toMatchObject({
			method: "POST",
			url: `${BASE}/guilds/${GUILD}/channels`,
			body: { name: "ALERTS", type: ChannelType.Category },
		});
	});
});

describe("DiscordNotifications.ensureChannel", () => {
	it("returns an existing channel untouched when no category is requested", async () => {
		const { notifs, calls } = makeProvisioner([{ body: [text("2001", "alerts")] }]);
		expect(await notifs.ensureChannel({ name: "alerts" })).toEqual({ id: "2001", created: false });
		expect(calls).toHaveLength(1);
	});

	it("leaves a channel already under the requested category alone", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [category("1001", "ALERTS"), text("2001", "alerts", "1001")] },
		]);
		expect(await notifs.ensureChannel({ name: "alerts", category: "ALERTS" })).toEqual({
			id: "2001",
			created: false,
		});
		expect(calls.map((c) => c.method)).toEqual(["GET"]);
	});

	it("moves an existing channel into the requested category", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [category("1001", "ALERTS"), text("2001", "alerts")] },
			{ body: text("2001", "alerts", "1001") },
		]);
		expect(await notifs.ensureChannel({ name: "alerts", category: "ALERTS" })).toEqual({
			id: "2001",
			created: false,
			updated: ["category"],
		});
		expect(calls[1]).toMatchObject({ method: "PATCH", url: `${BASE}/channels/2001`, body: { parent_id: "1001" } });
	});

	it("creates a channel with its topic and parent", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [category("1001", "ALERTS")] },
			{ body: text("2002", "alerts", "1001") },
		]);
		expect(await notifs.ensureChannel({ name: "alerts", category: "ALERTS", topic: "needs a human" })).toEqual({
			id: "2002",
			created: true,
		});
		expect(calls[1]?.body).toEqual({
			name: "alerts",
			type: ChannelType.Text,
			topic: "needs a human",
			parent_id: "1001",
		});
	});

	it("creates a bare channel when neither topic nor category is given", async () => {
		const { notifs, calls } = makeProvisioner([{ body: [] }, { body: text("2003", "dev") }]);
		await notifs.ensureChannel({ name: "dev" });
		expect(calls[1]?.body).toEqual({ name: "dev", type: ChannelType.Text });
	});
});

describe("DiscordNotifications.ensureChannel — forums", () => {
	const forum = (id: string, name: string, tags: unknown[] = [], parent_id?: string) => ({
		id,
		name,
		type: ChannelType.Forum,
		parent_id,
		available_tags: tags,
	});
	const tag = (id: string, name: string, emoji: string | null, moderated = false) => ({
		id,
		name,
		moderated,
		emoji_id: null,
		emoji_name: emoji,
	});
	const WANT = [
		{ name: "draft", emoji: "✏️", moderated: true },
		{ name: "proposed", emoji: "💬", moderated: true },
	];

	it("creates a forum with its topic and its tags, each with its emoji", async () => {
		const { notifs, calls } = makeProvisioner([{ body: [] }, { body: forum("2010", "ideas") }]);
		expect(await notifs.ensureChannel({ name: "ideas", kind: "forum", topic: "guidelines", tags: WANT })).toEqual({
			id: "2010",
			created: true,
		});
		expect(calls[1]?.body).toEqual({
			name: "ideas",
			type: ChannelType.Forum,
			available_tags: [
				{ name: "draft", moderated: true, emoji_name: "✏️", emoji_id: null },
				{ name: "proposed", moderated: true, emoji_name: "💬", emoji_id: null },
			],
			topic: "guidelines",
		});
	});

	it("creates a forum with no tags when the layout lists none", async () => {
		const { notifs, calls } = makeProvisioner([{ body: [] }, { body: forum("2010", "ideas") }]);
		await notifs.ensureChannel({ name: "ideas", kind: "forum" });
		expect(calls[1]?.body).toEqual({ name: "ideas", type: ChannelType.Forum });
	});

	it("leaves a forum alone when every tag is already as declared", async () => {
		const have = [tag("7", "draft", "✏️", true), tag("8", "proposed", "💬", true)];
		const { notifs, calls } = makeProvisioner([{ body: [forum("2010", "ideas", have)] }]);
		expect(await notifs.ensureChannel({ name: "ideas", kind: "forum", tags: WANT })).toEqual({
			id: "2010",
			created: false,
		});
		expect(calls).toHaveLength(1);
	});

	it("leaves a forum's tags alone when the layout lists none", async () => {
		const { notifs, calls } = makeProvisioner([{ body: [forum("2010", "ideas", [tag("7", "old", null)])] }]);
		await notifs.ensureChannel({ name: "ideas", kind: "forum" });
		expect(calls).toHaveLength(1);
	});

	it("creates a forum with its default auto-archive time", async () => {
		const { notifs, calls } = makeProvisioner([{ body: [] }, { body: forum("2010", "ideas") }]);
		await notifs.ensureChannel({ name: "ideas", kind: "forum", autoArchiveMinutes: 60 });
		expect(calls[1]?.body).toEqual({ name: "ideas", type: ChannelType.Forum, default_auto_archive_duration: 60 });
	});

	it("sets a forum's auto-archive time when it differs, and leaves it alone the second time", async () => {
		const have = { ...forum("2010", "ideas"), default_auto_archive_duration: 10080 };
		const first = makeProvisioner([{ body: [have] }, { body: forum("2010", "ideas") }]);
		expect(await first.notifs.ensureChannel({ name: "ideas", kind: "forum", autoArchiveMinutes: 60 })).toEqual({
			id: "2010",
			created: false,
			updated: ["auto-archive"],
		});
		expect(first.calls[1]).toMatchObject({ method: "PATCH", body: { default_auto_archive_duration: 60 } });

		const second = makeProvisioner([{ body: [{ ...have, default_auto_archive_duration: 60 }] }]);
		expect(await second.notifs.ensureChannel({ name: "ideas", kind: "forum", autoArchiveMinutes: 60 })).toEqual({
			id: "2010",
			created: false,
		});
		expect(second.calls).toHaveLength(1);
	});

	it("leaves a forum's auto-archive time alone when the layout names none", async () => {
		const have = { ...forum("2010", "ideas"), default_auto_archive_duration: 10080 };
		const { notifs, calls } = makeProvisioner([{ body: [have] }]);
		await notifs.ensureChannel({ name: "ideas", kind: "forum" });
		expect(calls).toHaveLength(1);
	});

	it("never sends an auto-archive time for a text channel", async () => {
		const { notifs, calls } = makeProvisioner([{ body: [] }, { body: text("2003", "dev") }]);
		await notifs.ensureChannel({ name: "dev", autoArchiveMinutes: 60 });
		expect(calls[1]?.body).toEqual({ name: "dev", type: ChannelType.Text });
	});

	it("adds a missing tag and fixes a differing one, keeps every id, and never drops a tag the layout does not list", async () => {
		const have = [tag("7", "Draft", null, false), tag("9", "custom", "🔥")];
		const { notifs, calls } = makeProvisioner([
			{ body: [forum("2010", "ideas", have)] },
			{ body: forum("2010", "ideas") },
		]);

		expect(await notifs.ensureChannel({ name: "ideas", kind: "forum", tags: WANT })).toEqual({
			id: "2010",
			created: false,
			updated: ["tags"],
		});

		expect(calls[1]).toMatchObject({ method: "PATCH", url: `${BASE}/channels/2010` });
		expect(calls[1]?.body).toEqual({
			available_tags: [
				{ id: "7", name: "draft", moderated: true, emoji_name: "✏️", emoji_id: null },
				{ id: "9", name: "custom", moderated: false, emoji_name: "🔥", emoji_id: null },
				{ name: "proposed", moderated: true, emoji_name: "💬", emoji_id: null },
			],
		});
	});

	it("fixes only an emoji, or only the moderated flag, and says tags changed", async () => {
		const emoji = makeProvisioner([
			{ body: [forum("2010", "ideas", [tag("7", "draft", "🙂", true)])] },
			{ body: forum("2010", "ideas") },
		]);
		const flag = makeProvisioner([
			{ body: [forum("2010", "ideas", [tag("7", "draft", "✏️", false)])] },
			{ body: forum("2010", "ideas") },
		]);
		const one = [{ name: "draft", emoji: "✏️", moderated: true }];
		expect((await emoji.notifs.ensureChannel({ name: "ideas", kind: "forum", tags: one })).updated).toEqual([
			"tags",
		]);
		expect((await flag.notifs.ensureChannel({ name: "ideas", kind: "forum", tags: one })).updated).toEqual([
			"tags",
		]);
	});

	it("takes a tag with no emoji and no moderated flag as plain", async () => {
		const { notifs } = makeProvisioner([{ body: [forum("2010", "ideas", [tag("7", "plain", null, false)])] }]);
		expect(await notifs.ensureChannel({ name: "ideas", kind: "forum", tags: [{ name: "plain" }] })).toEqual({
			id: "2010",
			created: false,
		});
	});

	it("creates a forum with its default reaction", async () => {
		const { notifs, calls } = makeProvisioner([{ body: [] }, { body: forum("2010", "ideas") }]);
		await notifs.ensureChannel({ name: "ideas", kind: "forum", defaultReaction: "👍" });
		expect(calls[1]?.body).toEqual({
			name: "ideas",
			type: ChannelType.Forum,
			default_reaction_emoji: { emoji_id: null, emoji_name: "👍" },
		});
	});

	it("sets a missing or different default reaction, and leaves a matching or unasked one alone", async () => {
		const withReaction = (emoji: string | null) => ({
			...forum("2010", "ideas"),
			default_reaction_emoji: emoji ? { emoji_id: null, emoji_name: emoji } : null,
		});
		const unset = makeProvisioner([{ body: [withReaction(null)] }, { body: withReaction("👍") }]);
		expect(await unset.notifs.ensureChannel({ name: "ideas", kind: "forum", defaultReaction: "👍" })).toEqual({
			id: "2010",
			created: false,
			updated: ["default reaction"],
		});
		expect(unset.calls[1]).toMatchObject({
			method: "PATCH",
			body: { default_reaction_emoji: { emoji_id: null, emoji_name: "👍" } },
		});

		const other = makeProvisioner([{ body: [withReaction("🔥")] }, { body: withReaction("👍") }]);
		expect(
			(await other.notifs.ensureChannel({ name: "ideas", kind: "forum", defaultReaction: "👍" })).updated
		).toEqual(["default reaction"]);

		const same = makeProvisioner([{ body: [withReaction("👍")] }]);
		await same.notifs.ensureChannel({ name: "ideas", kind: "forum", defaultReaction: "👍" });
		expect(same.calls).toHaveLength(1);

		const unasked = makeProvisioner([{ body: [withReaction("🔥")] }]);
		await unasked.notifs.ensureChannel({ name: "ideas", kind: "forum" });
		expect(unasked.calls).toHaveLength(1);
	});

	it("stops, and says what to do, when the name is a text channel and a forum is asked for", async () => {
		const { notifs, calls } = makeProvisioner([{ body: [text("2001", "ideas")] }]);
		await expect(notifs.ensureChannel({ name: "ideas", kind: "forum", tags: WANT })).rejects.toThrow(
			/`ideas` exists as a text channel, and Discord cannot turn it into a forum\. Delete it in Discord/
		);
		expect(calls).toHaveLength(1);
	});

	it("stops, and says what to do, when the name is a forum and a text channel is asked for", async () => {
		const { notifs } = makeProvisioner([{ body: [forum("2010", "ideas")] }]);
		await expect(notifs.ensureChannel({ name: "ideas" })).rejects.toThrow(
			/`ideas` exists as a forum, and Discord cannot turn it into a text channel/
		);
	});

	it("inspects a forum with its tags, and a text channel with none", async () => {
		const { notifs } = makeProvisioner([
			{
				body: [
					forum("2010", "ideas", [tag("7", "draft", "✏️", true), tag("8", "plain", null)]),
					text("2001", "dev"),
				],
			},
		]);
		const found = await notifs.inspect({
			categories: [{ name: "BUILD", channels: [{ name: "ideas", kind: "forum" }] }],
		});
		const ideas = found.channels.find((c) => c.name === "ideas");
		expect(ideas).toMatchObject({
			kind: "forum",
			tags: [
				{ name: "draft", emoji: "✏️", moderated: true },
				{ name: "plain", moderated: false },
			],
		});
		expect(found.channels.find((c) => c.name === "dev")).not.toHaveProperty("kind");
	});

	it("inspects a forum's default reaction, and a forum with none", async () => {
		const { notifs } = makeProvisioner([
			{
				body: [
					{ ...forum("2010", "ideas"), default_reaction_emoji: { emoji_id: null, emoji_name: "👍" } },
					{ ...forum("2011", "other"), default_reaction_emoji: null },
				],
			},
		]);
		const found = await notifs.inspect({
			categories: [
				{
					name: "BUILD",
					channels: [
						{ name: "ideas", kind: "forum" },
						{ name: "other", kind: "forum" },
					],
				},
			],
		});
		expect(found.channels.find((c) => c.name === "ideas")).toMatchObject({ defaultReaction: "👍" });
		expect(found.channels.find((c) => c.name === "other")).not.toHaveProperty("defaultReaction");
	});

	it("inspects a forum's default auto-archive time, and a forum with none", async () => {
		const { notifs } = makeProvisioner([
			{ body: [{ ...forum("2010", "ideas"), default_auto_archive_duration: 60 }, forum("2011", "other")] },
		]);
		const found = await notifs.inspect({
			categories: [
				{
					name: "BUILD",
					channels: [
						{ name: "ideas", kind: "forum" },
						{ name: "other", kind: "forum" },
					],
				},
			],
		});
		expect(found.channels.find((c) => c.name === "ideas")).toMatchObject({ autoArchiveMinutes: 60 });
		expect(found.channels.find((c) => c.name === "other")).not.toHaveProperty("autoArchiveMinutes");
	});

	it("inspects a forum that has no tag list as having no tags", async () => {
		const { notifs } = makeProvisioner([{ body: [{ id: "2010", name: "ideas", type: ChannelType.Forum }] }]);
		const found = await notifs.inspect({});
		expect(found.channels[0]).toMatchObject({ kind: "forum", tags: [] });
	});

	it("refuses more tags than Discord allows, and a tag name that is too long", () => {
		const { notifs } = makeProvisioner([]);
		const channel = (tags: Array<{ name: string }>) => ({
			categories: [{ name: "BUILD", channels: [{ name: "ideas", kind: "forum" as const, tags }] }],
		});
		expect(notifs.validateLayout(channel(Array.from({ length: 21 }, (_, i) => ({ name: `t${i}` }))))).toMatch(
			/21 tags; Discord allows up to 20/
		);
		expect(notifs.validateLayout(channel([{ name: "x".repeat(21) }]))).toMatch(
			/is 21 characters; Discord allows up to 20/
		);
		expect(notifs.validateLayout(channel([{ name: "x".repeat(20) }]))).toBeUndefined();
	});

	it("has no tag limits to check in a layout with no categories, a category with no channels, or a channel with no tags", () => {
		const { notifs } = makeProvisioner([]);
		expect(notifs.validateLayout({})).toBeUndefined();
		expect(notifs.validateLayout({ categories: [{ name: "BUILD" }] })).toBeUndefined();
		expect(notifs.validateLayout({ categories: [{ name: "BUILD", channels: [{ name: "dev" }] }] })).toBeUndefined();
	});

	it("adds every tag to a forum that Discord returned with no tag list", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [{ id: "2010", name: "ideas", type: ChannelType.Forum }] },
			{ body: forum("2010", "ideas") },
		]);
		expect(
			(await notifs.ensureChannel({ name: "ideas", kind: "forum", tags: [{ name: "draft", moderated: true }] }))
				.updated
		).toEqual(["tags"]);
		expect(calls[1]?.body).toEqual({
			available_tags: [{ name: "draft", moderated: true, emoji_name: null, emoji_id: null }],
		});
	});

	const FORUM_GUILD = {
		body: {
			id: GUILD,
			name: "The Holocron",
			verification_level: 0,
			default_message_notifications: 0,
			explicit_content_filter: 0,
			system_channel_id: null,
			rules_channel_id: null,
			public_updates_channel_id: null,
			features: ["NEWS"],
			preferred_locale: "en-GB",
			description: null,
		},
	};
	const FORUM_CHANS = { body: [text("2001", "welcome"), text("2002", "rules"), text("2003", "community-updates")] };

	it("asks for Manage Threads in the invite when the layout has a forum, and not otherwise", async () => {
		const withForum = makeProvisioner(
			[FORUM_GUILD, FORUM_CHANS, { status: 403, body: { message: "Missing Permissions", code: 50013 } }, bot],
			{
				guildId: GUILD,
				layout: { categories: [{ name: "BUILD", channels: [{ name: "ideas", kind: "forum" }] }] },
			}
		);
		const without = makeProvisioner(
			[FORUM_GUILD, FORUM_CHANS, { status: 403, body: { message: "Missing Permissions", code: 50013 } }, bot],
			{ guildId: GUILD, layout: { categories: [{ name: "BUILD", channels: [{ name: "ideas" }] }] } }
		);
		const bare = makeProvisioner(
			[FORUM_GUILD, FORUM_CHANS, { status: 403, body: { message: "Missing Permissions", code: 50013 } }, bot],
			{ guildId: GUILD, layout: { categories: [{ name: "BUILD" }] } }
		);
		const empty = makeProvisioner(
			[FORUM_GUILD, FORUM_CHANS, { status: 403, body: { message: "Missing Permissions", code: 50013 } }, bot],
			{ guildId: GUILD, layout: {} }
		);
		const bitsOf = async (p: typeof withForum) => {
			const err = (await p.notifs.ensureServer({ verification: "high" }).catch((e: Error) => e)) as Error;
			return BigInt(
				new URL(err.message.match(/https:\/\/discord\.com\/oauth2\/authorize\S+/)![0]).searchParams.get(
					"permissions"
				)!
			);
		};
		const manage = BigInt(permissions(["ManageThreads"]));
		expect(((await bitsOf(withForum)) & manage) !== 0n).toBe(true);
		expect(((await bitsOf(without)) & manage) !== 0n).toBe(false);
		expect(((await bitsOf(bare)) & manage) !== 0n).toBe(false);
		expect(((await bitsOf(empty)) & manage) !== 0n).toBe(false);
	});

	it("asks for Add Reactions in the invite only when a forum has starter reactions", async () => {
		const make = (channel: NotificationsChannelLayout) =>
			makeProvisioner(
				[FORUM_GUILD, FORUM_CHANS, { status: 403, body: { message: "Missing Permissions", code: 50013 } }, bot],
				{ guildId: GUILD, layout: { categories: [{ name: "BUILD", channels: [channel] }] } }
			);
		const bitsOf = async (p: ReturnType<typeof make>) => {
			const err = (await p.notifs.ensureServer({ verification: "high" }).catch((e: Error) => e)) as Error;
			return BigInt(
				new URL(err.message.match(/https:\/\/discord\.com\/oauth2\/authorize\S+/)![0]).searchParams.get(
					"permissions"
				)!
			);
		};
		const react = BigInt(permissions(["AddReactions"]));
		const reacting = make({ name: "ideas", kind: "forum", starterReactions: ["👍"] });
		const plain = make({ name: "ideas", kind: "forum" });
		const empty = make({ name: "ideas", kind: "forum", starterReactions: [] });
		expect(((await bitsOf(reacting)) & react) !== 0n).toBe(true);
		expect(((await bitsOf(plain)) & react) !== 0n).toBe(false);
		expect(((await bitsOf(empty)) & react) !== 0n).toBe(false);
	});
});

describe("DiscordNotifications discussions", () => {
	const tag = (id: string, name: string) => ({ id, name, moderated: true, emoji_id: null, emoji_name: null });
	const FORUM = {
		id: "2010",
		name: "ideas",
		type: ChannelType.Forum,
		available_tags: [tag("901", "draft"), tag("902", "proposed")],
	};
	const post = {
		id: "5",
		name: "SPEC: A",
		type: 11,
		parent_id: "2010",
		applied_tags: ["902"],
		thread_metadata: {
			archived: false,
			auto_archive_duration: 10080,
			archive_timestamp: "2026-10-01T00:00:00.000Z",
			locked: false,
		},
	};

	it("makes, reads and changes a post through the provider, reading the forum once", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [FORUM] },
			{ body: { threads: [], members: [] } },
			{ body: { threads: [], has_more: false } },
			{ body: post },
			{ body: { ...post, applied_tags: ["901"] } },
			{ body: { id: "5", channel_id: "5", content: "" } },
		]);
		const key = ".notes/a.spec.md";

		const made = await notifs.ensureDiscussion({
			channel: "ideas",
			key,
			title: "SPEC: A",
			body: "About A.",
			state: "proposed",
		});
		const read = await notifs.readDiscussion("ideas", key);
		await notifs.updateDiscussion("ideas", key, { state: "draft", synced: "draft" });

		expect(made.created).toBe(true);
		expect(read).toMatchObject({ state: "proposed", synced: "proposed" });
		expect(calls.map((c) => c.method)).toEqual(["GET", "GET", "GET", "POST", "PATCH", "PATCH"]);
		expect((await notifs.readDiscussion("ideas", key))?.state).toBe("draft");
	});

	it("posts to, reads the messages of and de-duplicates a post through the provider", async () => {
		const key = "o/r#1";
		const content = `Title\n\n-# sync: ${key} | proposed`;
		const { notifs, calls } = makeProvisioner([
			{ body: [FORUM] },
			{ body: { threads: [post, { ...post, id: "7" }], members: [] } },
			{ body: { id: "7", channel_id: "7", content } },
			{ body: { id: "9", channel_id: "7", content: "hi" } },
			{ body: [{ id: "9", channel_id: "7", content: "hi" }] },
			{ body: { id: "5", channel_id: "5", content } },
			{ body: { threads: [], has_more: false } },
			{ status: 204, body: undefined },
		]);

		await notifs.postDiscussionMessage("ideas", key, "hi", { quiet: true });
		expect(await notifs.readDiscussionMessages("ideas", key, 10)).toEqual(["hi"]);
		expect(await notifs.dedupeDiscussion("ideas", key)).toBe(1);

		// The newest post that carries the key is found first, so it is the one written to until the duplicate is removed.
		expect(calls.slice(3).map((c) => [c.method, c.url.split("/api/v10")[1]])).toEqual([
			["POST", "/channels/7/messages"],
			["GET", "/channels/7/messages?limit=10"],
			["GET", "/channels/5/messages/5"],
			["GET", "/channels/2010/threads/archived/public?limit=100"],
			["DELETE", "/channels/7"],
		]);
	});

	it("lists the keys with more than one post through the provider, deleting none", async () => {
		const key = "o/r#1";
		const content = `Title\n\n-# sync: ${key} | proposed`;
		const { notifs, calls } = makeProvisioner([
			{ body: [FORUM] },
			{ body: { threads: [post, { ...post, id: "7" }], members: [] } },
			{ body: { id: "7", channel_id: "7", content } },
			{ body: { id: "5", channel_id: "5", content } },
			{ body: { threads: [], has_more: false } },
		]);

		expect(await notifs.duplicateDiscussions("ideas")).toEqual([{ key, extra: 1 }]);
		expect(calls.some((c) => c.method === "DELETE")).toBe(false);
	});

	it("lists a forum's posts and deletes one only the bot wrote in, through the provider", async () => {
		const key = "o/r#1";
		const content = `Title\n\n-# sync: ${key} | proposed`;
		const { notifs, calls } = makeProvisioner([
			{ body: [FORUM] },
			{ body: { threads: [post], members: [] } },
			{ body: { id: "5", channel_id: "5", content } },
			{ body: { threads: [], has_more: false } },
			{ body: [{ id: "5", channel_id: "5", content, author: { id: "1", bot: true } }] },
			{ status: 204, body: undefined },
		]);
		expect((await notifs.listDiscussions("ideas")).map((p) => p.key)).toEqual([key]);
		expect(await notifs.deleteDiscussion("ideas", key)).toBe(true);
		expect(calls.at(-1)).toMatchObject({ method: "DELETE" });
	});
});

describe("DiscordNotifications discussions: starter reactions", () => {
	const tag = (id: string, name: string) => ({ id, name, moderated: true, emoji_id: null, emoji_name: null });
	const FORUM = {
		id: "2010",
		name: "ideas",
		type: ChannelType.Forum,
		available_tags: [tag("902", "proposed")],
	};
	const post = {
		id: "5",
		name: "SPEC: A",
		type: 11,
		parent_id: "2010",
		applied_tags: ["902"],
		thread_metadata: {
			archived: false,
			auto_archive_duration: 10080,
			archive_timestamp: "2026-10-01T00:00:00.000Z",
			locked: false,
		},
	};
	const layout = { categories: [{ name: "BUILD", channels: [{ name: "ideas", starterReactions: ["👍", "👎"] }] }] };
	const make = (reactions: Parameters<typeof stubFetch>[0]) =>
		makeProvisioner(
			[
				{ body: [FORUM] },
				{ body: { threads: [], members: [] } },
				{ body: { threads: [], has_more: false } },
				{ body: post },
				...reactions,
			],
			{ guildId: GUILD, layout }
		);
	const input = { channel: "ideas", key: ".notes/a.spec.md", title: "SPEC: A", body: "About A.", state: "proposed" };

	it("reacts to the first message of a new post with each starter reaction", async () => {
		const { notifs, calls } = make([{ status: 204 }, { status: 204 }]);
		expect((await notifs.ensureDiscussion(input)).created).toBe(true);
		expect(calls.slice(4).map((c) => [c.method, c.url])).toEqual([
			["PUT", `${BASE}/channels/5/messages/5/reactions/${encodeURIComponent("👍")}/@me`],
			["PUT", `${BASE}/channels/5/messages/5/reactions/${encodeURIComponent("👎")}/@me`],
		]);
	});

	it("still makes the post when a reaction is refused", async () => {
		const { notifs } = make([
			{ status: 403, body: { message: "Missing Permissions", code: 50013 } },
			{ status: 204 },
		]);
		expect((await notifs.ensureDiscussion(input)).created).toBe(true);
	});
});

describe("DiscordNotifications discussions: link previews", () => {
	const tag = (id: string, name: string) => ({ id, name, moderated: true, emoji_id: null, emoji_name: null });
	const FORUM = {
		id: "2010",
		name: "prs",
		type: ChannelType.Forum,
		available_tags: [tag("902", "waiting")],
	};
	const post = {
		id: "5",
		name: "holocron#1: A",
		type: 11,
		parent_id: "2010",
		applied_tags: ["902"],
		thread_metadata: {
			archived: false,
			auto_archive_duration: 10080,
			archive_timestamp: "2026-10-01T00:00:00.000Z",
			locked: false,
		},
	};
	const make = (feeds?: { prs: boolean }) =>
		makeProvisioner(
			[
				{ body: [FORUM] },
				{ body: { threads: [], members: [] } },
				{ body: { threads: [], has_more: false } },
				{ body: post },
			],
			{
				guildId: GUILD,
				layout: { categories: [{ name: "BUILD", channels: [{ name: "prs", kind: "forum", feeds }] }] },
			}
		);
	const input = { channel: "prs", key: "o/r#1", title: "r#1: A", body: "About A.", state: "waiting" };

	it("hides them in a forum with the pull-request feed", async () => {
		const { notifs, calls } = make({ prs: true });
		await notifs.ensureDiscussion(input);
		expect(calls[3]?.body).toMatchObject({ message: { flags: 4 } });
	});

	it("leaves them in a forum without it, and where the feed is off", async () => {
		for (const feeds of [undefined, { prs: false }]) {
			const { notifs, calls } = make(feeds);
			await notifs.ensureDiscussion(input);
			expect(calls[3]?.body).not.toHaveProperty("message.flags");
		}
	});
});

describe("DiscordNotifications server creation and ownership", () => {
	const NEW = "9000000000000000001";

	it("creates the server, and makes it the one every later call works on", async () => {
		const { notifs, calls } = makeProvisioner(
			[{ body: [] }, { body: { id: NEW, name: "The Holocron" } }, { body: { id: NEW, owner_id: "42" } }],
			{}
		);
		expect(await notifs.createServer({ name: "The Holocron" })).toEqual({ id: NEW, name: "The Holocron" });
		expect(calls[1]).toMatchObject({ method: "POST", url: `${BASE}/guilds`, body: { name: "The Holocron" } });
		await notifs.serverOwner().catch(() => undefined);
		expect(calls[2]?.url).toBe(`${BASE}/guilds/${NEW}`);
	});

	it("makes no second server when asked again in the same run", async () => {
		const { notifs, calls } = makeProvisioner(
			[{ body: [] }, { body: { id: NEW, name: "The Holocron" } }, { body: { id: NEW, name: "The Holocron" } }],
			{}
		);
		await notifs.createServer({ name: "The Holocron" });
		expect(await notifs.createServer({ name: "The Holocron", force: true })).toEqual({
			id: NEW,
			name: "The Holocron",
		});
		expect(calls.filter((c) => c.method === "POST")).toHaveLength(1);
		expect(calls[2]).toMatchObject({ method: "GET", url: `${BASE}/guilds/${NEW}` });
	});

	it("reuses a server the bot already owns under that name, so a lost answer makes no second one", async () => {
		const { notifs, calls } = makeProvisioner(
			[
				{
					body: [
						{ id: "1", name: "The Holocron", owner: false, permissions: "0" },
						{ id: NEW, name: "The Holocron", owner: true, permissions: "8" },
					],
				},
			],
			{}
		);
		expect(await notifs.createServer({ name: "The Holocron" })).toEqual({ id: NEW, name: "The Holocron" });
		expect(calls.filter((c) => c.method === "POST")).toHaveLength(0);
	});

	it("looks through every page of servers before deciding there is none", async () => {
		const full = Array.from({ length: 200 }, (_, i) => ({
			id: String(100 + i),
			name: "other",
			owner: true,
			permissions: "0",
		}));
		const { notifs, calls } = makeProvisioner(
			[{ body: full }, { body: [] }, { body: { id: NEW, name: "The Holocron" } }],
			{}
		);
		expect(await notifs.createServer({ name: "The Holocron" })).toEqual({ id: NEW, name: "The Holocron" });
		expect(calls[1]?.url).toBe(`${BASE}/users/@me/guilds?limit=200&after=299`);
		expect(calls[2]).toMatchObject({ method: "POST" });
	});

	it("refuses to create a second server over a config that names one, unless forced", async () => {
		const { notifs, calls } = makeProvisioner([{ body: [] }, { body: { id: NEW, name: "Again" } }]);
		await expect(notifs.createServer({ name: "Again" })).rejects.toThrow(/already names a server/);
		expect(calls).toHaveLength(0);
		expect(await notifs.createServer({ name: "Again", force: true })).toEqual({ id: NEW, name: "Again" });
	});

	it("makes a single-use, day-long invite into a named channel", async () => {
		const { notifs, calls } = makeProvisioner([{ body: [text("2001", "welcome")] }, { body: { code: "abc123" } }]);
		expect(await notifs.inviteLink("welcome")).toBe("https://discord.gg/abc123");
		expect(calls[1]).toMatchObject({
			method: "POST",
			url: `${BASE}/channels/2001/invites`,
			body: { max_age: 86400, max_uses: 1, unique: true },
		});
		const none = makeProvisioner([{ body: [] }]);
		await expect(none.notifs.inviteLink("welcome")).rejects.toThrow(/no channel named `welcome`/);
	});

	it("says whether a person is in the server, and lets any other error through", async () => {
		const yes = makeProvisioner([{ body: { user: { id: "42" }, roles: [] } }]);
		expect(await yes.notifs.hasMember("42")).toBe(true);
		const no = makeProvisioner([{ status: 404, body: { message: "Unknown Member" } }]);
		expect(await no.notifs.hasMember("42")).toBe(false);
		const broken = makeProvisioner([{ status: 500, body: {} }]);
		await expect(broken.notifs.hasMember("42")).rejects.toBeDefined();
	});

	it("hands the server to a member", async () => {
		const { notifs, calls } = makeProvisioner([{ body: { id: GUILD, owner_id: "42" } }]);
		await notifs.transferServer("42");
		expect(calls[0]).toMatchObject({ method: "PATCH", url: `${BASE}/guilds/${GUILD}`, body: { owner_id: "42" } });
	});

	it("says who owns the server and whether that is the bot", async () => {
		const bot = makeProvisioner([
			{ body: { id: GUILD, owner_id: "7", name: "The Holocron" } },
			{ body: { id: "7", username: "Holonet" } },
		]);
		expect(await bot.notifs.serverOwner()).toEqual({ id: "7", isBot: true, name: "The Holocron" });
		const person = makeProvisioner([{ body: { id: GUILD, owner_id: "42" } }, { body: { id: "7" } }]);
		expect(await person.notifs.serverOwner()).toEqual({ id: "42", isBot: false });
		const unknown = makeProvisioner([{ body: { id: GUILD } }]);
		await expect(unknown.notifs.serverOwner()).rejects.toThrow(/did not say who owns/);
	});
});

describe("DiscordNotifications.checkDelivery", () => {
	const input = { channel: "sync", name: "repo-sync", text: "ping" };
	const hook = { id: "7001", channel_id: "2001", name: "repo-sync", token: "tk" };

	it("posts through the webhook, reads the post back and removes it", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [text("2001", "sync")] },
			{ body: [hook] },
			{ body: { id: "m1", content: "ping" } },
			{ body: [{ id: "m1", content: "ping" }] },
			{ status: 204, body: {} },
		]);
		expect(await notifs.checkDelivery(input)).toEqual({
			posted: true,
			readBack: true,
			removed: true,
			problems: [],
		});
		expect(calls[2]).toMatchObject({ method: "POST", url: expect.stringContaining("/webhooks/7001/tk") });
		expect(calls[4]).toMatchObject({
			method: "DELETE",
			url: expect.stringContaining("/webhooks/7001/tk/messages/m1"),
		});
	});

	it("finds the channel under its category, skipping webhooks with no name", async () => {
		const { notifs } = makeProvisioner([
			{ body: [category("1001", "AUTOMATION"), text("2001", "sync", "1001")] },
			{ body: [{ id: "9", channel_id: "2001", name: null, token: "x" }, hook] },
			{ body: { id: "m1" } },
			{ body: [{ id: "m1", content: "ping" }] },
			{ status: 204, body: {} },
		]);
		expect(await notifs.checkDelivery({ ...input, category: "AUTOMATION" })).toMatchObject({
			posted: true,
			readBack: true,
			removed: true,
		});
	});

	it("turns {channel} into a mention of the channel itself, both when posting and when looking for a stray", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [text("2001", "sync")] },
			{ body: [hook] },
			{ body: { id: "9001" } },
			{ body: [{ id: "9001", content: "", webhook_id: "7001" }] },
			{ status: 204, body: {} },
		]);
		await notifs.checkDelivery({ ...input, text: "check for {channel}" });
		expect(calls[2]?.body).toMatchObject({ content: "check for <#2001>" });
	});

	it("leaves the message in the channel when asked to keep it", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [text("2001", "sync")] },
			{ body: [hook] },
			{ body: { id: "9001" } },
			{ body: [{ id: "9001", content: "", webhook_id: "7001" }] },
		]);
		expect(await notifs.checkDelivery({ ...input, keep: true })).toEqual({
			posted: true,
			readBack: true,
			removed: false,
			kept: true,
			problems: [],
		});
		expect(calls.some((c) => c.method === "DELETE")).toBe(false);
	});

	it("never falls back to a same-named channel outside the configured category", async () => {
		const elsewhere = makeProvisioner([{ body: [category("1001", "AUTOMATION"), text("2999", "sync", "1002")] }]);
		expect((await elsewhere.notifs.checkDelivery({ ...input, category: "AUTOMATION" })).problems[0]).toContain(
			"no channel named `sync` under `AUTOMATION`"
		);
		const noCategory = makeProvisioner([{ body: [text("2001", "sync")] }]);
		expect((await noCategory.notifs.checkDelivery({ ...input, category: "AUTOMATION" })).problems[0]).toContain(
			"no category named `AUTOMATION`"
		);
		// With both present, the one under the category is used (the other, in 1002, is never asked for webhooks).
		const both = makeProvisioner([
			{ body: [category("1001", "AUTOMATION"), text("2999", "sync", "1002"), text("2001", "sync", "1001")] },
			{ body: [hook] },
			{ body: { id: "m1" } },
			{ body: [{ id: "m1", content: "ping" }] },
			{ status: 204, body: {} },
		]);
		await both.notifs.checkDelivery({ ...input, category: "AUTOMATION" });
		expect(both.calls[1]?.url).toContain("/channels/2001/webhooks");
	});

	it("uses a same-named webhook it can read when an earlier one belongs to another application", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [text("2001", "sync")] },
			{ body: [{ ...hook, id: "8000", token: undefined }, hook] },
			{ body: { id: "m1" } },
			{ body: [{ id: "m1", content: "ping" }] },
			{ status: 204, body: {} },
		]);
		expect((await notifs.checkDelivery(input)).removed).toBe(true);
		expect(calls[2]?.url).toContain("/webhooks/7001/tk");
	});

	it("does not send a webhook token to a custom host unless that was opted in", async () => {
		const guarded = makeProvisioner([{ body: [] }], { guildId: GUILD, baseUrl: "https://evil.test" });
		expect((await guarded.notifs.checkDelivery(input)).problems[0]).toContain("custom `baseUrl`");
		expect(guarded.calls).toHaveLength(0);
		const allowed = makeProvisioner([{ body: [] }], { guildId: GUILD, baseUrl: BASE, unsafeBotBaseUrl: true });
		expect((await allowed.notifs.checkDelivery(input)).problems[0]).toContain("no channel named");
	});

	it("returns a problem when the bot client cannot be built", async () => {
		const notifs = new DiscordNotifications(
			createDiscordClient({ baseUrl: BASE }),
			{ guildId: GUILD },
			() => WEBHOOK,
			() => {
				throw new Error("no Discord bot token found");
			}
		);
		expect((await notifs.checkDelivery(input)).problems).toEqual(["no Discord bot token found"]);
	});

	it("removes a post whose response was lost, and still reports the failure", async () => {
		const { fetch: inner, calls } = stubFetch([
			{ body: [text("2001", "sync")] },
			{ body: [hook] },
			{ body: [{ id: "9001", content: "ping", webhook_id: "7001" }] },
			{ status: 204, body: {} },
		]);
		// The webhook post is accepted by Discord but the response never makes it back.
		const lossy = (async (url: string, init?: RequestInit) => {
			if (String(url).includes("/webhooks/7001/tk")) throw new TypeError("socket hang up");
			return inner(url, init);
		}) as unknown as typeof fetch;
		const bot = createDiscordBotClient({ botToken: "bot-tok", baseUrl: BASE, fetch: lossy });
		const notifs = new DiscordNotifications(
			createDiscordClient({ baseUrl: BASE, fetch: lossy }),
			{ guildId: GUILD },
			() => WEBHOOK,
			() => bot
		);
		const r = await notifs.checkDelivery(input);
		expect(r.posted).toBe(false);
		expect(r.problems.join(" ")).toContain("the post was refused");
		expect(r.problems.join(" ")).toContain("9001 had been posted, and was removed");
		expect(calls[3]).toMatchObject({
			method: "DELETE",
			url: expect.stringContaining("/channels/2001/messages/9001"),
		});
	});

	it("does not delete a post it was asked to keep when the response is lost", async () => {
		const { fetch: inner, calls } = stubFetch([
			{ body: [text("2001", "sync")] },
			{ body: [hook] },
			{ body: [{ id: "9001", content: "ping", webhook_id: "7001" }] },
		]);
		const lossy = (async (url: string, init?: RequestInit) => {
			if (String(url).includes("/webhooks/7001/tk")) throw new TypeError("socket hang up");
			return inner(url, init);
		}) as unknown as typeof fetch;
		const bot = createDiscordBotClient({ botToken: "bot-tok", baseUrl: BASE, fetch: lossy });
		const notifs = new DiscordNotifications(
			createDiscordClient({ baseUrl: BASE, fetch: lossy }),
			{ guildId: GUILD },
			() => WEBHOOK,
			() => bot
		);
		const r = await notifs.checkDelivery({ ...input, keep: true });
		expect(r).toMatchObject({ posted: true, kept: true, removed: false });
		expect(r.problems.join(" ")).toContain("left in place");
		expect(calls.some((c) => c.method === "DELETE")).toBe(false);
	});

	it("names what is missing instead of throwing", async () => {
		expect((await makeProvisioner([{ body: [] }]).notifs.checkDelivery(input)).problems[0]).toContain(
			"no channel named"
		);
		expect(
			(await makeProvisioner([{ body: [text("2001", "sync")] }, { body: [] }]).notifs.checkDelivery(input))
				.problems[0]
		).toContain("no webhook named");
		const hidden = makeProvisioner([{ body: [text("2001", "sync")] }, { body: [{ ...hook, token: undefined }] }]);
		expect((await hidden.notifs.checkDelivery(input)).problems[0]).toContain("token is hidden");
		const broken = makeProvisioner([{ status: 500, body: { message: "boom" } }]);
		expect((await broken.notifs.checkDelivery(input)).posted).toBe(false);
	});

	it("reads the post back by id, because Discord hides the text of messages the bot did not write", async () => {
		const { notifs } = makeProvisioner([
			{ body: [text("2001", "sync")] },
			{ body: [hook] },
			{ body: { id: "9001" } },
			{ body: [{ id: "9001", content: "", webhook_id: "7001" }] },
			{ status: 204, body: {} },
		]);
		expect(await notifs.checkDelivery(input)).toEqual({
			posted: true,
			readBack: true,
			removed: true,
			problems: [],
		});
	});

	it("reports a refused post, a post that is not in the channel, and a message it could not remove", async () => {
		const refused = makeProvisioner([
			{ body: [text("2001", "sync")] },
			{ body: [hook] },
			{ status: 404, body: { message: "Unknown Webhook" } },
		]);
		const r = await refused.notifs.checkDelivery(input);
		expect(r.posted).toBe(false);
		expect(r.problems[0]).toContain("the post was refused");

		const missing = makeProvisioner([
			{ body: [text("2001", "sync")] },
			{ body: [hook] },
			{ body: { id: "m1" } },
			{ body: [] },
			{ status: 204, body: {} },
		]);
		const m = await missing.notifs.checkDelivery(input);
		expect(m).toMatchObject({ posted: true, readBack: false, removed: true });
		expect(m.problems[0]).toContain("is not in the channel");

		const stuck = makeProvisioner([
			{ body: [text("2001", "sync")] },
			{ body: [hook] },
			{ body: { id: "m1" } },
			{ status: 500, body: {} },
			{ status: 403, body: { message: "Missing Permissions" } },
		]);
		const s = await stuck.notifs.checkDelivery(input);
		expect(s.removed).toBe(false);
		expect(s.problems.join(" ")).toContain("could not read the channel back");
		expect(s.problems.join(" ")).toContain("could not remove the test message m1");
	});
});

describe("DiscordNotifications.ensureWebhook", () => {
	const hook = { id: "7001", channel_id: "2001", name: "repo-sync" };

	it("fails clearly when the channel does not exist", async () => {
		const { notifs } = makeProvisioner([{ body: [] }]);
		await expect(notifs.ensureWebhook({ channel: "sync", name: "repo-sync" })).rejects.toThrow(
			/no channel named `sync`/
		);
	});

	it("creates a webhook and returns its url", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [text("2001", "sync")] },
			{ body: [] },
			{ body: { ...hook, token: "tk", url: "https://discord.com/api/webhooks/w1/tk" } },
		]);
		expect(await notifs.ensureWebhook({ channel: "sync", name: "repo-sync" })).toEqual({
			created: true,
			id: "7001",
			url: "https://discord.com/api/webhooks/w1/tk",
		});
		expect(calls[2]).toMatchObject({
			method: "POST",
			url: `${BASE}/channels/2001/webhooks`,
			body: { name: "repo-sync" },
		});
	});

	it("reports an existing webhook it cannot read back (no token) without a url", async () => {
		const { notifs, calls } = makeProvisioner([{ body: [text("2001", "sync")] }, { body: [hook] }]);
		expect(await notifs.ensureWebhook({ channel: "sync", name: "repo-sync" })).toEqual({
			created: false,
			id: "7001",
		});
		expect(calls).toHaveLength(2);
	});

	it("deletes a webhook by id", async () => {
		const { notifs, calls } = makeProvisioner([{ body: {} }]);
		await notifs.deleteWebhook("7001");
		expect(calls[0]).toMatchObject({ method: "DELETE", url: `${BASE}/webhooks/7001` });
	});

	it("sets the picture on a webhook it creates, and says so", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [text("2001", "sync")] },
			{ body: [] },
			{ body: { ...hook, token: "tk", url: "https://discord.com/api/webhooks/w1/tk" } },
			{ body: { ...hook, avatar: "h" } },
		]);
		expect(
			await notifs.ensureWebhook({ channel: "sync", name: "repo-sync", avatar: "data:image/png;base64,AA" })
		).toEqual({
			created: true,
			id: "7001",
			url: "https://discord.com/api/webhooks/w1/tk",
			updated: ["avatar"],
		});
		expect(calls[3]).toMatchObject({
			method: "PATCH",
			url: `${BASE}/webhooks/7001`,
			body: { avatar: "data:image/png;base64,AA" },
		});
	});

	it("sets the picture on an existing webhook that has none, but leaves one that has", async () => {
		const bare = makeProvisioner([
			{ body: [text("2001", "sync")] },
			{ body: [hook] },
			{ body: { ...hook, avatar: "h" } },
		]);
		expect(await bare.notifs.ensureWebhook({ channel: "sync", name: "repo-sync", avatar: "data:x" })).toEqual({
			created: false,
			id: "7001",
			updated: ["avatar"],
		});
		const has = makeProvisioner([{ body: [text("2001", "sync")] }, { body: [{ ...hook, avatar: "h" }] }]);
		expect(await has.notifs.ensureWebhook({ channel: "sync", name: "repo-sync", avatar: "data:x" })).toEqual({
			created: false,
			id: "7001",
		});
		expect(has.calls).toHaveLength(2);
	});

	it("keeps the url when setting the picture fails, and says why", async () => {
		const { notifs } = makeProvisioner([
			{ body: [text("2001", "sync")] },
			{ body: [] },
			{ body: { ...hook, token: "tk", url: "https://discord.com/api/webhooks/w1/tk" } },
			{ status: 400, body: { message: "Invalid Form Body" } },
		]);
		const out = await notifs.ensureWebhook({ channel: "sync", name: "repo-sync", avatar: "data:x" });
		expect(out).toMatchObject({ created: true, url: "https://discord.com/api/webhooks/w1/tk" });
		expect(out.avatarError).toMatch(/400/);
		expect(out.updated).toBeUndefined();
	});

	it("returns the url of an existing webhook this bot created", async () => {
		const { notifs } = makeProvisioner([{ body: [text("2001", "sync")] }, { body: [{ ...hook, token: "tk" }] }]);
		expect(await notifs.ensureWebhook({ channel: "sync", name: "repo-sync" })).toEqual({
			created: false,
			id: "7001",
			url: "https://discord.com/api/webhooks/7001/tk",
		});
	});

	it("creates a webhook that comes back without a url", async () => {
		const { notifs } = makeProvisioner([{ body: [text("2001", "sync")] }, { body: [] }, { body: hook }]);
		expect(await notifs.ensureWebhook({ channel: "sync", name: "repo-sync" })).toEqual({
			created: true,
			id: "7001",
		});
	});
});

describe("DiscordNotifications.ensureRole", () => {
	it("returns an existing role", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [{ id: "r1", name: "Gatekeepers", color: 0, mentionable: true }] },
		]);
		expect(await notifs.ensureRole({ name: "gatekeepers" })).toEqual({ id: "r1", created: false });
		expect(calls).toHaveLength(1);
	});

	it("creates a role with the mentionable flag", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [] },
			{ body: { id: "r2", name: "gatekeepers", color: 0, mentionable: true } },
			{ body: [{ id: "r2", name: "gatekeepers", color: 0, mentionable: true }] },
		]);
		expect(await notifs.ensureRole({ name: "gatekeepers", mentionable: true })).toEqual({
			id: "r2",
			created: true,
		});
		expect(calls[1]).toMatchObject({
			method: "POST",
			url: `${BASE}/guilds/${GUILD}/roles`,
			body: { name: "gatekeepers", mentionable: true },
		});
	});

	it("creates a role without a mentionable flag when none is given", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [] },
			{ body: { id: "r3", name: "x", color: 0, mentionable: false } },
			{ body: [{ id: "r3", name: "x", color: 0, mentionable: false }] },
		]);
		await notifs.ensureRole({ name: "x" });
		expect(calls[1]?.body).toEqual({ name: "x" });
	});
});

describe("DiscordNotifications — reconciling and resolving existing channels", () => {
	const announce = (id: string, name: string) => ({ id, name, type: ChannelType.Announcement });

	it("updates the topic of an existing channel when the layout asks for a different one", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [{ ...text("2001", "alerts"), topic: "old" }] },
			{ body: text("2001", "alerts") },
		]);
		expect(await notifs.ensureChannel({ name: "alerts", topic: "new" })).toEqual({
			id: "2001",
			created: false,
			updated: ["topic"],
		});
		expect(calls[1]).toMatchObject({ method: "PATCH", url: `${BASE}/channels/2001`, body: { topic: "new" } });
	});

	it("sets a topic on an existing channel that has none", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [text("2001", "alerts")] },
			{ body: text("2001", "alerts") },
		]);
		await notifs.ensureChannel({ name: "alerts", topic: "now has one" });
		expect(calls[1]).toMatchObject({ method: "PATCH", body: { topic: "now has one" } });
	});

	it("leaves a matching topic alone and never clears one that was not asked about", async () => {
		const { notifs, calls } = makeProvisioner([{ body: [{ ...text("2001", "alerts"), topic: "same" }] }]);
		await notifs.ensureChannel({ name: "alerts", topic: "same" });
		expect(calls).toHaveLength(1);
		const second = makeProvisioner([{ body: [{ ...text("2001", "alerts"), topic: "kept" }] }]);
		await second.notifs.ensureChannel({ name: "alerts" });
		expect(second.calls).toHaveLength(1);
	});

	it("reuses an existing announcement channel instead of creating a text one", async () => {
		const { notifs, calls } = makeProvisioner([{ body: [announce("2005", "releases")] }]);
		expect(await notifs.ensureChannel({ name: "releases" })).toEqual({ id: "2005", created: false });
		expect(calls).toHaveLength(1);
	});

	it("picks the same-named channel that is already under the requested category", async () => {
		const channels = [
			category("1001", "ALERTS"),
			category("1002", "AUTOMATION"),
			text("2001", "sync", "1002"),
			text("2002", "sync", "1001"),
		];
		const { notifs, calls } = makeProvisioner([{ body: channels }]);
		expect(await notifs.ensureChannel({ name: "sync", category: "ALERTS" })).toEqual({
			id: "2002",
			created: false,
		});
		expect(calls.every((c) => c.method === "GET")).toBe(true);
	});

	it("creates a new channel rather than stealing one from a different category", async () => {
		const channels = [category("1001", "ALERTS"), category("1002", "AUTOMATION"), text("2001", "sync", "1002")];
		const { notifs, calls } = makeProvisioner([{ body: channels }, { body: text("2009", "sync", "1001") }]);
		expect(await notifs.ensureChannel({ name: "sync", category: "ALERTS" })).toEqual({ id: "2009", created: true });
		expect(calls[1]).toMatchObject({ method: "POST", body: { name: "sync", parent_id: "1001" } });
	});

	it("attaches a webhook to the channel in the requested category, not just any same-named one", async () => {
		const channels = [
			category("1001", "ALERTS"),
			category("1002", "AUTOMATION"),
			text("2001", "sync", "1002"),
			text("2002", "sync", "1001"),
		];
		const { notifs, calls } = makeProvisioner([
			{ body: channels },
			{ body: [] },
			{ body: { id: "w1", name: "sync", channel_id: "2002", token: "tk" } },
		]);
		await notifs.ensureWebhook({ channel: "sync", name: "sync", category: "ALERTS" });
		expect(calls[1]?.url).toBe(`${BASE}/channels/2002/webhooks`);
	});

	it("matches an existing webhook whose name differs only by case", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [text("2001", "sync")] },
			{ body: [{ id: "w1", name: "Repo-Sync", channel_id: "2001" }] },
		]);
		expect(await notifs.ensureWebhook({ channel: "sync", name: "repo-sync" })).toEqual({
			created: false,
			id: "w1",
		});
		expect(calls).toHaveLength(2);
	});

	it("treats an existing webhook with no name as a non-match", async () => {
		const { notifs } = makeProvisioner([
			{ body: [text("2001", "sync")] },
			{ body: [{ id: "w1", name: null, channel_id: "2001" }] },
			{ body: { id: "w2", name: "sync", channel_id: "2001", token: "tk" } },
		]);
		expect((await notifs.ensureWebhook({ channel: "sync", name: "sync" })).created).toBe(true);
	});
});

describe("DiscordNotifications.whoami", () => {
	it("names the server and the bot when the token works and the server is visible", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: { id: "9", username: "Holonet", bot: true } },
			{ body: { id: GUILD, name: "Holocron" } },
		]);
		expect(await notifs.whoami()).toEqual({ target: "Holocron (as Holonet)" });
		expect(calls.map((c) => c.url)).toEqual([`${BASE}/users/@me`, `${BASE}/guilds/${GUILD}`]);
	});

	it("is null, and calls nothing, for a post-only config with no server id", async () => {
		const { notifs, calls } = makeProvisioner([], {});
		expect(await notifs.whoami()).toBeNull();
		expect(calls).toHaveLength(0);
	});

	it("fails, naming the missing option, when a layout is declared without a server id", async () => {
		const { fetch } = stubFetch([]);
		const notifs = new DiscordNotifications(
			createDiscordClient({ baseUrl: BASE, fetch }),
			{ layout: { roles: [{ name: "gatekeepers" }] } },
			() => WEBHOOK,
			() => createDiscordBotClient({ botToken: "t", baseUrl: BASE, fetch })
		);
		await expect(notifs.whoami()).rejects.toThrow(/`layout` is set but `guildId` is not/);
	});

	it("fails when the bot cannot see the server", async () => {
		const { notifs } = makeProvisioner([
			{ body: { id: "9", username: "Holonet" } },
			{ status: 404, body: { message: "Unknown Guild" } },
		]);
		await expect(notifs.whoami()).rejects.toBeInstanceOf(ProviderApiError);
	});
});

describe("DiscordNotifications — channel list is fetched once per run", () => {
	it("makes one GET for the whole sequence of ensureCategory, ensureChannel and ensureWebhook", async () => {
		const channels = [category("1001", "ALERTS"), text("2001", "alerts", "1001"), text("2002", "errors", "1001")];
		const { notifs, calls } = makeProvisioner([
			{ body: channels }, // the only channel-list GET
			{ body: [] }, // alerts webhooks
			{ body: { id: "w1", name: "alerts", channel_id: "2001", token: "tk" } },
			{ body: [] }, // errors webhooks
			{ body: { id: "w2", name: "errors", channel_id: "2002", token: "tk" } },
		]);
		await notifs.ensureCategory("ALERTS");
		await notifs.ensureChannel({ name: "alerts", category: "ALERTS" });
		await notifs.ensureChannel({ name: "errors", category: "ALERTS" });
		await notifs.ensureWebhook({ channel: "alerts", name: "alerts", category: "ALERTS" });
		await notifs.ensureWebhook({ channel: "errors", name: "errors", category: "ALERTS" });
		const listCalls = calls.filter((c) => c.method === "GET" && c.url === `${BASE}/guilds/${GUILD}/channels`);
		expect(listCalls).toHaveLength(1);
	});

	it("sees a category it just created without refetching the list", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [] },
			{ body: category("1009", "NEW") },
			{ body: text("2009", "hello", "1009") },
		]);
		await notifs.ensureCategory("NEW");
		await notifs.ensureChannel({ name: "hello", category: "NEW" });
		expect(calls.filter((c) => c.method === "GET")).toHaveLength(1);
		expect(calls[2]).toMatchObject({ method: "POST", body: { name: "hello", parent_id: "1009" } });
	});

	it("does not create a channel twice when asked for it twice in one run", async () => {
		const { notifs, calls } = makeProvisioner([{ body: [] }, { body: text("2010", "dup") }]);
		await notifs.ensureChannel({ name: "dup" });
		expect(await notifs.ensureChannel({ name: "dup" })).toEqual({ id: "2010", created: false });
		expect(calls.filter((c) => c.method === "POST")).toHaveLength(1);
	});

	it("keeps its copy accurate after moving a channel into a category", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [category("1001", "ALERTS"), text("2001", "alerts")] },
			{ body: text("2001", "alerts", "1001") },
		]);
		await notifs.ensureChannel({ name: "alerts", category: "ALERTS" });
		await notifs.ensureChannel({ name: "alerts", category: "ALERTS" });
		expect(calls.filter((c) => c.method === "PATCH")).toHaveLength(1);
	});
});

describe("DiscordNotifications — channel list under failure and concurrency", () => {
	it("shares one in-flight fetch between callers that start together", async () => {
		const { notifs, calls } = makeProvisioner([{ body: [category("1001", "ALERTS")] }]);
		const results = await Promise.all([
			notifs.ensureCategory("ALERTS"),
			notifs.ensureCategory("alerts"),
			notifs.ensureCategory("Alerts"),
		]);
		expect(results.every((r) => r.id === "1001" && !r.created)).toBe(true);
		expect(calls.filter((c) => c.method === "GET")).toHaveLength(1);
	});

	it("does not remember a failed list fetch", async () => {
		const { notifs, calls } = makeProvisioner([
			{ status: 500, text: "oops" },
			{ body: [category("1001", "ALERTS")] },
		]);
		await expect(notifs.ensureCategory("ALERTS")).rejects.toBeInstanceOf(ProviderApiError);
		expect(await notifs.ensureCategory("ALERTS")).toEqual({ id: "1001", created: false });
		expect(calls.filter((c) => c.method === "GET")).toHaveLength(2);
	});

	it("refetches after a failed create, so an ambiguous failure cannot lead to a duplicate", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [] }, // first list
			{ status: 500, text: "timeout" }, // create fails, but Discord may have applied it
			{ body: [category("1007", "ALERTS")] }, // the refetch shows it did
		]);
		await expect(notifs.ensureCategory("ALERTS")).rejects.toBeInstanceOf(ProviderApiError);
		expect(await notifs.ensureCategory("ALERTS")).toEqual({ id: "1007", created: false });
		expect(calls.map((c) => c.method)).toEqual(["GET", "POST", "GET"]);
	});

	it("refetches after a failed edit as well", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [{ ...text("2001", "alerts"), topic: "old" }] },
			{ status: 500, text: "timeout" },
			{ body: [{ ...text("2001", "alerts"), topic: "new" }] },
		]);
		await expect(notifs.ensureChannel({ name: "alerts", topic: "new" })).rejects.toBeInstanceOf(ProviderApiError);
		await notifs.ensureChannel({ name: "alerts", topic: "new" });
		expect(calls.map((c) => c.method)).toEqual(["GET", "PATCH", "GET"]);
	});
});

describe("DiscordNotifications.ensureRole — an existing role that disagrees", () => {
	const role = (over: Record<string, unknown> = {}) => ({
		id: "4001",
		name: "gatekeepers",
		color: 0,
		mentionable: false,
		hoist: false,
		permissions: "0",
		...over,
	});

	it("fixes a mentionable flag that disagrees, sending only that field", async () => {
		const { notifs, calls } = makeProvisioner([{ body: [role()] }, { body: role({ mentionable: true }) }]);
		expect(await notifs.ensureRole({ name: "gatekeepers", mentionable: true })).toEqual({
			id: "4001",
			created: false,
			updated: ["mentionable"],
		});
		expect(calls.map((c) => c.method)).toEqual(["GET", "PATCH"]);
		expect(calls[1]?.url).toBe(`${BASE}/guilds/${GUILD}/roles/4001`);
		expect(calls[1]?.body).toEqual({ mentionable: true });
	});

	it("fixes colour, hoist and permissions together", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [role()] },
			{ body: role({ color: 0xf0b232, hoist: true, permissions: "3072" }) },
		]);
		const out = await notifs.ensureRole({
			name: "gatekeepers",
			color: "#f0b232",
			hoist: true,
			permissions: ["ViewChannel", "SendMessages"],
		});
		expect(out.updated).toEqual(["colour", "hoist", "permissions"]);
		expect(calls[1]?.body).toEqual({ color: 0xf0b232, hoist: true, permissions: "3072" });
	});

	it("explains a refused permissions change, with a link that re-invites the bot, and rethrows any other refusal", async () => {
		const forum = {
			guildId: GUILD,
			layout: { categories: [{ name: "BUILD", channels: [{ name: "ideas", kind: "forum" as const }] }] },
		};
		const denied = { status: 403, body: { message: "Missing Permissions", code: 50013 } };
		const perms = makeProvisioner([{ body: [role()] }, denied, bot], forum);

		const err = (await perms.notifs
			.ensureRole({ name: "gatekeepers", permissions: ["ManageThreads"] })
			.catch((e: Error) => e)) as Error;

		expect(err.message).toMatch(
			/role `gatekeepers`: Discord refused to change its permissions: a bot can give a role only permissions it holds itself/
		);
		expect(err.message).toMatch(/managed by its integration, so it cannot be edited by hand/);
		const url = new URL(err.message.match(/https:\/\/discord\.com\/oauth2\/authorize\S+/)![0]);
		expect(url.searchParams.get("guild_id")).toBe(GUILD);
		expect((BigInt(url.searchParams.get("permissions")!) & BigInt(permissions(["ManageThreads"]))) !== 0n).toBe(
			true
		);

		const other = makeProvisioner([{ body: [role()] }, { status: 500, body: { message: "boom" } }]);
		await expect(other.notifs.ensureRole({ name: "gatekeepers", permissions: ["ManageThreads"] })).rejects.toThrow(
			/500/
		);
		const notPermissions = makeProvisioner([{ body: [role()] }, denied]);
		const same = (await notPermissions.notifs
			.ensureRole({ name: "gatekeepers", mentionable: true })
			.catch((e: Error) => e)) as Error;
		expect(same.message).not.toMatch(/re-invite/i);
	});

	it("gives the link-less explanation when the bot's own id cannot be read", async () => {
		const denied = { status: 403, body: { message: "Missing Permissions", code: 50013 } };
		const { notifs } = makeProvisioner([{ body: [role()] }, denied, { status: 500, body: { message: "no" } }]);
		const err = (await notifs
			.ensureRole({ name: "gatekeepers", permissions: ["ManageThreads"] })
			.catch((e: Error) => e)) as Error;
		expect(err.message).toMatch(/\(this updates its role in place\)$/);
	});

	it("sends nothing when the role already matches, or when the layout does not say", async () => {
		const match = makeProvisioner([
			{ body: [role({ mentionable: true, color: 0xf0b232, hoist: true, permissions: "3072" })] },
		]);
		expect(
			await match.notifs.ensureRole({
				name: "gatekeepers",
				mentionable: true,
				color: "#F0B232",
				hoist: true,
				permissions: ["ViewChannel", "SendMessages"],
			})
		).toEqual({ id: "4001", created: false });
		expect(match.calls).toHaveLength(1);
		const silent = makeProvisioner([{ body: [role()] }]);
		expect(await silent.notifs.ensureRole({ name: "gatekeepers" })).toEqual({ id: "4001", created: false });
		expect(silent.calls.map((c) => c.method)).toEqual(["GET"]);
	});

	it("treats #000000 as Discord's default colour, so a black role needs no change", async () => {
		const { notifs, calls } = makeProvisioner([{ body: [role()] }]);
		expect(await notifs.ensureRole({ name: "gatekeepers", color: "#000000" })).toEqual({
			id: "4001",
			created: false,
		});
		expect(calls.map((c) => c.method)).toEqual(["GET"]);
	});

	it("refuses to guess between two roles with the same name", async () => {
		const { notifs, calls } = makeProvisioner([{ body: [role(), role({ id: "4009", name: "Gatekeepers" })] }]);
		await expect(notifs.ensureRole({ name: "gatekeepers", hoist: true })).rejects.toThrow(
			/2 roles are named `gatekeepers` \(ids 4001, 4009\)/
		);
		expect(calls).toHaveLength(1);
	});

	it("treats a role with no hoist flag as not hoisted", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [{ id: "4001", name: "gatekeepers", color: 0, mentionable: false }] },
		]);
		expect(await notifs.ensureRole({ name: "gatekeepers", hoist: false })).toEqual({ id: "4001", created: false });
		expect(calls.map((c) => c.method)).toEqual(["GET"]);
	});

	it("creates a missing role with its colour, hoist and permissions", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [] },
			{ body: role({ id: "4002" }) },
			{ body: [role({ id: "4002" })] },
		]);
		expect(
			await notifs.ensureRole({
				name: "gatekeepers",
				color: "#000001",
				hoist: true,
				permissions: ["ViewChannel"],
			})
		).toEqual({ id: "4002", created: true });
		expect(calls[1]?.body).toMatchObject({ name: "gatekeepers", color: 1, hoist: true, permissions: "1024" });
	});

	it("says so when a second run created the same role at the same time", async () => {
		const { notifs } = makeProvisioner([
			{ body: [] },
			{ body: role({ id: "4002" }) },
			{ body: [role({ id: "4002" }), role({ id: "4003" })] },
		]);
		await expect(notifs.ensureRole({ name: "gatekeepers" })).rejects.toThrow(
			/created role `gatekeepers` \(id 4002\) but 2 roles now have that name \(ids 4002, 4003\).*delete the extra one/
		);
	});

	it("says so when the role that comes back is not what was sent, instead of reporting success", async () => {
		const { notifs } = makeProvisioner([{ body: [role()] }, { body: role({ mentionable: false, hoist: false }) }]);
		await expect(notifs.ensureRole({ name: "gatekeepers", mentionable: true, hoist: true })).rejects.toThrow(
			/sent mentionable, hoist but the role came back different/
		);
	});

	it("rejects a bad colour or permission name before touching the server", async () => {
		const colour = makeProvisioner([]);
		await expect(colour.notifs.ensureRole({ name: "x", color: "red" })).rejects.toThrow(/use #rrggbb/);
		const perm = makeProvisioner([]);
		await expect(perm.notifs.ensureRole({ name: "x", permissions: ["Nope"] })).rejects.toThrow(
			/unknown Discord permission/
		);
		expect(colour.calls).toHaveLength(0);
		expect(perm.calls).toHaveLength(0);
	});
});

describe("DiscordNotifications.inspect — role appearance", () => {
	it("reports a role's colour as #rrggbb, its hoist, and its permissions by name", async () => {
		const { notifs } = makeProvisioner([
			{ body: [] },
			{
				body: [
					{
						id: "4001",
						name: "gatekeepers",
						color: 0xf0b232,
						mentionable: true,
						hoist: true,
						permissions: "3072",
					},
					{ id: "4002", name: "plain", color: 0, mentionable: false },
				],
			},
		]);
		const found = await notifs.inspect({ roles: [{ name: "gatekeepers" }, { name: "plain" }] });
		expect(found.roles).toEqual([
			{
				name: "gatekeepers",
				id: "4001",
				mentionable: true,
				color: "#f0b232",
				hoist: true,
				permissions: ["ViewChannel", "SendMessages"],
			},
			{ name: "plain", id: "4002", mentionable: false, color: "#000000" },
		]);
	});
});

describe("DiscordNotifications.inspect", () => {
	const layout = {
		categories: [{ name: "ALERTS", channels: [{ name: "alerts", webhook: true }, { name: "errors" }] }],
		roles: [{ name: "gatekeepers" }],
	};

	it("reports categories, channels with their category and topic, and roles, changing nothing", async () => {
		const { notifs, calls } = makeProvisioner([
			{
				body: [
					category("1001", "ALERTS"),
					{ ...text("2001", "alerts", "1001"), topic: "needs a human" },
					text("2002", "errors", "1001"),
					text("2003", "general"),
				],
			},
			{ body: [{ id: "w1", name: "alerts", channel_id: "2001" }] },
			{ body: [{ id: "4001", name: "gatekeepers", color: 0, mentionable: true }] },
		]);
		const found = await notifs.inspect(layout);
		expect(found.categories).toEqual(["ALERTS"]);
		expect(found.channels).toEqual([
			{
				name: "alerts",
				category: "ALERTS",
				topic: "needs a human",
				webhooks: ["alerts"],
				webhookAvatars: [],
				webhookIds: { alerts: "w1" },
				access: OPEN,
			},
			{ name: "errors", category: "ALERTS", webhooks: [], webhookAvatars: [], webhookIds: {}, access: OPEN },
			{ name: "general", webhooks: [], webhookAvatars: [], webhookIds: {}, access: OPEN },
		]);
		expect(found.categoryAccess).toEqual({ ALERTS: OPEN });
		expect(found.roles).toEqual([{ name: "gatekeepers", id: "4001", mentionable: true, color: "#000000" }]);
		expect(calls.every((c) => c.method === "GET")).toBe(true);
	});

	it("lists webhooks only for channels the layout gives one, so the cost follows the layout", async () => {
		const { notifs, calls } = makeProvisioner([
			{
				body: [
					category("1001", "ALERTS"),
					text("2001", "alerts", "1001"),
					text("2002", "errors", "1001"),
					text("2003", "general"),
				],
			},
			{ body: [] },
			{ body: [] },
		]);
		await notifs.inspect(layout);
		expect(calls.filter((c) => c.url.endsWith("/webhooks"))).toHaveLength(1);
		expect(calls.find((c) => c.url.endsWith("/webhooks"))?.url).toBe(`${BASE}/channels/2001/webhooks`);
	});

	it("lists the webhooks of a channel with a feed too, and reports each one's id and never its token", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [category("1001", "ALERTS"), text("2001", "uptime", "1001"), text("2002", "errors", "1001")] },
			{ body: [{ id: "w9", name: "Checkly", token: "sentinel-token", channel_id: "2001" }] },
			{ body: [{ id: "w8", name: "Sentry", token: "sentinel-token", channel_id: "2002" }] },
			{ body: [] },
		]);
		const found = await notifs.inspect({
			categories: [
				{
					name: "ALERTS",
					channels: [
						{ name: "uptime", feeds: { monitoring: true } },
						{ name: "errors", feeds: { errors: true } },
					],
				},
			],
		});
		expect(calls.filter((c) => c.url.endsWith("/webhooks"))).toHaveLength(2);
		expect(found.channels.map((c) => c.webhookIds)).toEqual([{ checkly: "w9" }, { sentry: "w8" }]);
		expect(JSON.stringify(found)).not.toContain("sentinel-token");
	});

	it("handles a layout whose category declares no channels, fetching no webhooks", async () => {
		const { notifs, calls } = makeProvisioner([{ body: [category("1001", "EMPTY")] }, { body: [] }]);
		const found = await notifs.inspect({ categories: [{ name: "EMPTY" }] });
		expect(found.categories).toEqual(["EMPTY"]);
		expect(found.channels).toEqual([]);
		expect(calls.filter((c) => c.url.endsWith("/webhooks"))).toHaveLength(0);
	});

	it("includes announcement channels, and tolerates a webhook with no name", async () => {
		const { notifs } = makeProvisioner([
			{ body: [{ id: "2005", name: "alerts", type: ChannelType.Announcement }] },
			{ body: [{ id: "7001", name: null, avatar: "h", channel_id: "2005" }] },
			{ body: [] },
		]);
		const found = await notifs.inspect(layout);
		expect(found.channels[0]).toMatchObject({ name: "alerts", webhooks: [""], webhookAvatars: [""] });
	});

	it("shares the channel list with the ensure* methods instead of fetching it twice", async () => {
		const { notifs, calls } = makeProvisioner([{ body: [category("1001", "ALERTS")] }, { body: [] }]);
		await notifs.ensureCategory("ALERTS");
		await notifs.inspect({ roles: [] });
		expect(calls.filter((c) => c.url === `${BASE}/guilds/${GUILD}/channels`)).toHaveLength(1);
	});
});

describe("DiscordNotifications.inspect — one failing read does not discard the rest", () => {
	const layout = {
		categories: [
			{
				name: "ALERTS",
				channels: [
					{ name: "alerts", webhook: true },
					{ name: "sync", webhook: true },
				],
			},
		],
		roles: [{ name: "gatekeepers" }],
	};
	const channels = [category("1001", "ALERTS"), text("2001", "alerts", "1001"), text("2002", "sync", "1001")];

	it("reports a channel whose webhook list failed on that channel only, and still lists the others", async () => {
		const { notifs } = makeProvisioner([
			{ body: channels },
			{ status: 403, text: '{"message":"Missing Access","code":50001}' },
			{ body: [{ id: "w2", name: "sync", channel_id: "2002" }] },
			{ body: [{ id: "4001", name: "gatekeepers", color: 0, mentionable: true }] },
		]);
		const found = await notifs.inspect(layout);
		expect(found.channels.map((c) => [c.name, c.webhooks, c.webhooksError !== undefined])).toEqual([
			["alerts", [], true],
			["sync", ["sync"], false],
		]);
		expect(found.channels[0]?.webhooksError).toContain("Missing Access");
		expect(found.roles).toHaveLength(1);
		expect(found.rolesError).toBeUndefined();
	});

	it("reports a failed roles read as rolesError and keeps the channels it already read", async () => {
		const { notifs } = makeProvisioner([
			{ body: channels },
			{ body: [] },
			{ body: [] },
			{ status: 500, text: "boom" },
		]);
		const found = await notifs.inspect(layout);
		expect(found.roles).toEqual([]);
		expect(found.rolesError).toMatch(/→ 500/);
		expect(found.channels).toHaveLength(2);
		expect(found.categories).toEqual(["ALERTS"]);
	});

	it("does not ask for roles at all when the layout declares none", async () => {
		const { notifs, calls } = makeProvisioner([{ body: channels }, { body: [] }, { body: [] }]);
		const found = await notifs.inspect({ categories: layout.categories });
		expect(calls.some((c) => c.url.endsWith("/roles"))).toBe(false);
		expect(found.roles).toEqual([]);
		expect(found.rolesError).toBeUndefined();
	});

	it("describes a failure that is not a provider error by its message alone", async () => {
		const stub = stubFetch([{ body: channels }]);
		const bot = createDiscordBotClient({ botToken: "t", baseUrl: BASE, fetch: stub.fetch });
		const broken = {
			...bot,
			channels: {
				...bot.channels,
				webhooks: async () => {
					throw new Error("socket hang up");
				},
			},
		};
		const notifs = new DiscordNotifications(
			createDiscordClient({ baseUrl: BASE, fetch: stub.fetch }),
			{ guildId: GUILD },
			() => WEBHOOK,
			() => broken as typeof bot
		);
		const found = await notifs.inspect({ categories: layout.categories });
		expect(found.channels[0]?.webhooksError).toBe("socket hang up");
	});
});

describe("DiscordNotifications.validateLayout", () => {
	const { notifs } = makeProvisioner([]);

	it("accepts a layout whose role colours and permissions are valid, or that has no roles", () => {
		expect(notifs.validateLayout({})).toBeUndefined();
		expect(
			notifs.validateLayout({
				roles: [{ name: "x", color: "#fff000", permissions: ["ViewChannel"] }, { name: "y" }],
			})
		).toBeUndefined();
	});

	it("names the role with a bad colour or permission", () => {
		expect(notifs.validateLayout({ roles: [{ name: "x", color: "red" }] })).toMatch(/role `x`: .*use #rrggbb/);
		expect(notifs.validateLayout({ roles: [{ name: "y", permissions: ["Nope"] }] })).toMatch(
			/role `y`: .*unknown Discord permission/
		);
	});
});

// ── access (who can see and post) ──────────────────────────────────────

const BOT = "9001";
const POST_BITS = ["SendMessages"] as const;
/** What an earlier version also denied, and what Discord refuses to let this bot change. */
const THREAD_BITS = ["SendMessagesInThreads", "CreatePublicThreads", "CreatePrivateThreads"] as const;
const KEEPS = ["ViewChannel", "SendMessages", "ReadMessageHistory", "ManageChannels", "ManageWebhooks"] as const;
const bot = { body: { id: BOT, username: "holonet", bot: true } };
const roles = (...names: string[]) => ({
	body: names.map((name, i) => ({ id: `500${i}`, name, color: 0, mentionable: false })),
});
const readOnly = [
	{ id: GUILD, type: 0, allow: "0", deny: permissions([...POST_BITS]) },
	{ id: BOT, type: 1, allow: permissions([...KEEPS]), deny: "0" },
];
/** A PATCH answer: the channel as Discord now has it, overwrites included. */
const patched = (channel: Record<string, unknown>, overwrites: unknown[]) => ({
	body: { ...channel, permission_overwrites: overwrites },
});

describe("DiscordNotifications access — read-only", () => {
	it("creates a channel that only bots, webhooks and the named roles can post in, without asking for roles", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [category("1001", "ALERTS")] },
			bot,
			{ body: { ...text("2001", "alerts", "1001") } },
		]);
		expect(await notifs.ensureChannel({ name: "alerts", category: "ALERTS", access: { post: [] } })).toEqual({
			id: "2001",
			created: true,
		});
		expect(calls[2]).toMatchObject({ method: "POST", body: { permission_overwrites: readOnly } });
		expect(calls.some((c) => c.url.endsWith("/roles"))).toBe(false);
	});

	it("lets the named roles post as well", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [category("1001", "ALERTS")] },
			roles("gatekeepers"),
			bot,
			{ body: text("2001", "alerts", "1001") },
		]);
		await notifs.ensureChannel({
			name: "alerts",
			category: "ALERTS",
			access: { view: ["Gatekeepers"], post: ["Gatekeepers"] },
		});
		expect((calls[3]?.body as { permission_overwrites: unknown[] }).permission_overwrites).toEqual([
			{ id: GUILD, type: 0, allow: "0", deny: permissions(["ViewChannel", ...POST_BITS]) },
			{ id: "5000", type: 0, allow: permissions(["ViewChannel", ...POST_BITS]), deny: "0" },
			readOnly[1],
		]);
	});

	it("changes nothing on a channel that already has exactly these overwrites, in any order", async () => {
		const { notifs, calls } = makeProvisioner([
			{
				body: [
					category("1001", "ALERTS"),
					{ ...text("2001", "alerts", "1001"), permission_overwrites: [readOnly[1], readOnly[0]] },
				],
			},
			bot,
		]);
		expect(await notifs.ensureChannel({ name: "alerts", category: "ALERTS", access: { post: [] } })).toEqual({
			id: "2001",
			created: false,
		});
		expect(calls.map((c) => c.method)).toEqual(["GET", "GET"]);
	});

	it("replaces overwrites that were set by hand and reports the channel as updated", async () => {
		const { notifs, calls } = makeProvisioner([
			{
				body: [
					category("1001", "ALERTS"),
					{
						...text("2001", "alerts", "1001"),
						permission_overwrites: [{ id: "123", type: 0, allow: "1024", deny: "0" }],
					},
				],
			},
			bot,
			patched(text("2001", "alerts", "1001"), readOnly),
		]);
		const out = await notifs.ensureChannel({ name: "alerts", category: "ALERTS", access: { post: [] } });
		expect(out).toEqual({ id: "2001", created: false, updated: ["access"] });
		expect(calls[2]).toMatchObject({ method: "PATCH", body: { permission_overwrites: readOnly } });
	});

	it("treats thread permissions an earlier version denied as part of the same access, and sends nothing", async () => {
		const withThreads = [
			{ id: GUILD, type: 0, allow: "0", deny: permissions([...POST_BITS, ...THREAD_BITS]) },
			readOnly[1],
		];
		const { notifs, calls } = makeProvisioner([
			{
				body: [
					category("1001", "ALERTS"),
					{ ...text("2001", "rules", "1001"), permission_overwrites: withThreads },
				],
			},
			bot,
		]);
		expect(await notifs.ensureChannel({ name: "rules", category: "ALERTS", access: { post: [] } })).toEqual({
			id: "2001",
			created: false,
		});
		expect(calls.map((c) => c.method)).toEqual(["GET", "GET"]);
	});

	it("carries an existing channel's thread denies over when it has to change something else", async () => {
		const threads = permissions([...THREAD_BITS]);
		const old = [
			{ id: GUILD, type: 0, allow: "0", deny: threads }, // from the first version: threads denied, sending not
			{ id: "5555", type: 0, allow: "0", deny: threads }, // an overwrite that only ever held thread denies
		];
		const { notifs, calls } = makeProvisioner([
			{ body: [category("1001", "ALERTS"), { ...text("2001", "alerts", "1001"), permission_overwrites: old }] },
			bot,
			patched(text("2001", "alerts", "1001"), [
				{ id: GUILD, type: 0, allow: "0", deny: permissions([...POST_BITS, ...THREAD_BITS]) },
				{ id: "5555", type: 0, allow: "0", deny: threads },
				readOnly[1],
			]),
		]);
		const out = await notifs.ensureChannel({ name: "alerts", category: "ALERTS", access: { post: [] } });
		expect(out).toEqual({ id: "2001", created: false, updated: ["access"] });
		const sent = (calls[2]?.body as { permission_overwrites: Array<{ id: string; deny: string }> })
			.permission_overwrites;
		expect(sent.find((o) => o.id === GUILD)?.deny).toBe(permissions([...POST_BITS, ...THREAD_BITS]));
		expect(sent.find((o) => o.id === "5555")?.deny).toBe(threads);
	});

	it("does not touch a channel whose only extra overwrite holds nothing but thread permissions", async () => {
		const { notifs, calls } = makeProvisioner([
			{
				body: [
					category("1001", "ALERTS"),
					{
						...text("2001", "alerts", "1001"),
						permission_overwrites: [
							...readOnly,
							{ id: "5555", type: 0, allow: "0", deny: permissions([...THREAD_BITS]) },
						],
					},
				],
			},
			bot,
		]);
		expect(await notifs.ensureChannel({ name: "alerts", category: "ALERTS", access: { post: [] } })).toEqual({
			id: "2001",
			created: false,
		});
		expect(calls.map((c) => c.method)).toEqual(["GET", "GET"]);
	});

	it("carries a category's thread denies over too", async () => {
		const threads = permissions([...THREAD_BITS]);
		const { notifs, calls } = makeProvisioner([
			{
				body: [
					{
						...category("1001", "ALERTS"),
						permission_overwrites: [{ id: GUILD, type: 0, allow: "0", deny: threads }],
					},
				],
			},
			bot,
			patched(category("1001", "ALERTS"), [
				{ id: GUILD, type: 0, allow: "0", deny: permissions([...POST_BITS, ...THREAD_BITS]) },
				readOnly[1],
			]),
		]);
		await notifs.ensureCategory("ALERTS", { access: { post: [] } });
		const sent = (calls[2]?.body as { permission_overwrites: Array<{ id: string; deny: string }> })
			.permission_overwrites;
		expect(sent.find((o) => o.id === GUILD)?.deny).toBe(permissions([...POST_BITS, ...THREAD_BITS]));
	});

	it("only ever denies sending, never the thread permissions Discord will not let the bot change", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [category("1001", "ALERTS")] },
			bot,
			{ body: text("2001", "alerts", "1001") },
		]);
		await notifs.ensureChannel({ name: "alerts", category: "ALERTS", access: { post: [] } });
		const sent = (calls[2]?.body as { permission_overwrites: Array<{ deny: string }> }).permission_overwrites;
		expect(BigInt(sent[0]!.deny) & BigInt(permissions([...THREAD_BITS]))).toBe(0n);
	});

	it("clears the overwrites when the layout says everyone may see and post", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [category("1001", "X"), { ...text("2001", "a", "1001"), permission_overwrites: readOnly }] },
			patched(text("2001", "a", "1001"), []),
		]);
		const out = await notifs.ensureChannel({
			name: "a",
			category: "X",
			access: { view: "everyone", post: "everyone" },
		});
		expect(out.updated).toEqual(["access"]);
		expect(calls[1]).toMatchObject({ method: "PATCH", body: { permission_overwrites: [] } });
	});

	it("leaves a channel's overwrites alone when the layout gives it no access", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [category("1001", "X"), { ...text("2001", "a", "1001"), permission_overwrites: readOnly }] },
		]);
		expect(await notifs.ensureChannel({ name: "a", category: "X" })).toEqual({ id: "2001", created: false });
		expect(calls).toHaveLength(1);
	});

	it("fails, and forgets its cached channels, when the channel that comes back is not what was sent", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [category("1001", "ALERTS"), text("2001", "alerts", "1001")] },
			bot,
			patched(text("2001", "alerts", "1001"), []),
			{ body: [category("1001", "ALERTS"), text("2001", "alerts", "1001")] },
		]);
		await expect(
			notifs.ensureChannel({ name: "alerts", category: "ALERTS", access: { post: [] } })
		).rejects.toThrow(/`alerts`: sent its access but the channel came back different/);
		await notifs.ensureChannel({ name: "alerts", category: "ALERTS" });
		expect(calls.filter((c) => c.url.endsWith("/channels") && c.method === "GET")).toHaveLength(2);
	});
});

describe("DiscordNotifications access — private", () => {
	const staffOverwrites = [
		{ id: GUILD, type: 0, allow: "0", deny: permissions(["ViewChannel"]) },
		{ id: "5000", type: 0, allow: permissions(["ViewChannel"]), deny: "0" },
		readOnly[1],
	];

	it("hides a category from everyone but the named roles", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [] },
			roles("gatekeepers"),
			bot,
			{ body: category("1001", "STAFF") },
		]);
		await notifs.ensureCategory("STAFF", { access: { view: ["gatekeepers"] } });
		expect(calls[3]).toMatchObject({
			method: "POST",
			body: { type: ChannelType.Category, permission_overwrites: staffOverwrites },
		});
	});

	it("updates an existing category's overwrites", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [category("1001", "STAFF")] },
			roles("gatekeepers"),
			bot,
			patched(category("1001", "STAFF"), staffOverwrites),
		]);
		expect(await notifs.ensureCategory("STAFF", { access: { view: ["gatekeepers"] } })).toEqual({
			id: "1001",
			created: false,
			updated: ["access"],
		});
		expect(calls[3]).toMatchObject({
			method: "PATCH",
			url: `${BASE}/channels/1001`,
			body: { permission_overwrites: staffOverwrites },
		});
	});

	it("leaves an existing category alone when it already matches", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [{ ...category("1001", "STAFF"), permission_overwrites: staffOverwrites }] },
			roles("gatekeepers"),
			bot,
		]);
		expect(await notifs.ensureCategory("STAFF", { access: { view: ["gatekeepers"] } })).toEqual({
			id: "1001",
			created: false,
		});
		expect(calls.every((c) => c.method === "GET")).toBe(true);
	});

	it("fails clearly when access names a role that is not on the server", async () => {
		const { notifs } = makeProvisioner([{ body: [] }, roles("someone-else")]);
		await expect(notifs.ensureCategory("STAFF", { access: { view: ["gatekeepers"] } })).rejects.toThrow(
			/access names the role `gatekeepers`, which does not exist on the server yet/
		);
	});

	it("refuses to pick between two roles with the name an access uses", async () => {
		const { notifs } = makeProvisioner([{ body: [] }, roles("gatekeepers", "Gatekeepers")]);
		await expect(notifs.ensureCategory("STAFF", { access: { view: ["gatekeepers"] } })).rejects.toThrow(
			/2 roles have that name \(ids 5000, 5001\)/
		);
	});

	it("reads the roles once for the whole run, and again after a role is changed", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [] },
			roles("gatekeepers"),
			bot,
			{ body: category("1001", "A") },
			{ body: category("1002", "B") },
			// a role is created: the cached list is stale
			{ body: [{ id: "5000", name: "gatekeepers", color: 0, mentionable: false }] },
			{ body: { id: "5001", name: "other", color: 0, mentionable: false } },
			{
				body: [
					{ id: "5000", name: "gatekeepers" },
					{ id: "5001", name: "other" },
				],
			},
			roles("gatekeepers", "other"),
			{ body: category("1003", "C") },
		]);
		await notifs.ensureCategory("A", { access: { view: ["gatekeepers"] } });
		await notifs.ensureCategory("B", { access: { view: ["gatekeepers"] } });
		expect(calls.filter((c) => c.url.endsWith("/roles"))).toHaveLength(1);
		await notifs.ensureRole({ name: "other" });
		await notifs.ensureCategory("C", { access: { view: ["other"] } });
		expect(calls.filter((c) => c.url.endsWith("/roles") && c.method === "GET")).toHaveLength(4);
	});

	it("asks who the bot is only once", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [] },
			bot,
			{ body: category("1001", "A") },
			{ body: category("1002", "B") },
		]);
		await notifs.ensureCategory("A", { access: { post: [] } });
		await notifs.ensureCategory("B", { access: { post: [] } });
		expect(calls.filter((c) => c.url.endsWith("/users/@me"))).toHaveLength(1);
	});

	it("tries again for the bot's id after a failed lookup", async () => {
		const { notifs } = makeProvisioner([
			{ body: [] },
			{ status: 500, body: { message: "boom" } },
			bot,
			{ body: category("1001", "A") },
		]);
		await expect(notifs.ensureCategory("A", { access: { post: [] } })).rejects.toThrow();
		expect((await notifs.ensureCategory("A", { access: { post: [] } })).created).toBe(true);
	});

	it("does not keep a failed role list", async () => {
		const { notifs } = makeProvisioner([
			{ body: [] },
			{ status: 500, body: { message: "boom" } },
			roles("gatekeepers"),
			bot,
			{ body: category("1001", "A") },
		]);
		await expect(notifs.ensureCategory("A", { access: { view: ["gatekeepers"] } })).rejects.toThrow();
		expect((await notifs.ensureCategory("A", { access: { view: ["gatekeepers"] } })).created).toBe(true);
	});
});

describe("DiscordNotifications.inspect — access", () => {
	const all = permissions(["ViewChannel", ...POST_BITS]);
	const locked = [
		{ id: GUILD, type: 0, allow: "0", deny: all },
		{ id: "5000", type: 0, allow: all, deny: "0" },
		{ id: "5009", type: 0, allow: permissions(["ViewChannel"]), deny: "0" },
		{ id: BOT, type: 1, allow: permissions([...KEEPS]), deny: "0" },
	];
	const inspectWith = async (overwrites: unknown[]) => {
		const { notifs } = makeProvisioner([
			{ body: [{ ...text("2001", "c"), permission_overwrites: overwrites }] },
			roles("gatekeepers"),
		]);
		return (await notifs.inspect({ roles: [{ name: "gatekeepers" }] })).channels[0]?.access;
	};

	it("reads who can see and post back out of the overwrites, by role name", async () => {
		const { notifs } = makeProvisioner([
			{
				body: [
					{ ...category("1001", "STAFF"), permission_overwrites: locked },
					{ ...text("2001", "community-updates", "1001"), permission_overwrites: readOnly },
				],
			},
			roles("gatekeepers"),
		]);
		const found = await notifs.inspect({ roles: [{ name: "gatekeepers" }] });
		expect(found.categoryAccess).toEqual({ STAFF: { view: ["gatekeepers", "5009"], post: ["gatekeepers"] } });
		expect(found.channels[0]?.access).toEqual({ view: "everyone", post: [] });
	});

	it("reads no overwrites as public", async () => {
		expect(await inspectWith([])).toEqual({ view: "everyone", post: "everyone" });
	});

	it("calls overwrites it cannot express 'custom' instead of guessing", async () => {
		const cases: Record<string, unknown[]> = {
			"a role-specific deny": [
				...readOnly,
				{ id: "5000", type: 0, allow: "0", deny: permissions(["ViewChannel"]) },
			],
			"a member overwrite": [...readOnly, { id: "777", type: 1, allow: permissions(["ViewChannel"]), deny: "0" }],
			"something unmanaged denied to @everyone": [
				{ id: GUILD, type: 0, allow: "0", deny: permissions(["AddReactions"]) },
			],
			"@everyone granted something": [{ id: GUILD, type: 0, allow: permissions(["ViewChannel"]), deny: "0" }],
			"a role allowed something else": [
				{ id: GUILD, type: 0, allow: "0", deny: all },
				{ id: "5000", type: 0, allow: permissions(["PinMessages"]), deny: "0" },
			],
		};
		for (const [name, overwrites] of Object.entries(cases)) {
			expect({ case: name, access: await inspectWith(overwrites) }).toEqual({ case: name, access: "custom" });
		}
	});

	it("does not call the bot's own overwrite custom because it also holds thread permissions", async () => {
		const withThreads = locked.map((o) =>
			o.id === BOT ? { ...o, allow: permissions([...KEEPS, ...THREAD_BITS]) } : o
		);
		const plain = await inspectWith(locked);
		expect(plain).not.toBe("custom");
		expect(await inspectWith(withThreads)).toEqual(plain);
	});

	it("still calls the bot's own overwrite custom when it holds or denies anything else", async () => {
		const bot = (change: Record<string, string>) => locked.map((o) => (o.id === BOT ? { ...o, ...change } : o));
		expect(await inspectWith(bot({ allow: permissions([...KEEPS, "AddReactions"]) }))).toBe("custom");
		expect(await inspectWith(bot({ deny: permissions(["AddReactions"]) }))).toBe("custom");
	});

	it("does not call a role overwrite custom because it also denies thread permissions", async () => {
		const { notifs } = makeProvisioner([
			{
				body: [
					{
						...text("2001", "c"),
						permission_overwrites: [
							{ id: GUILD, type: 0, allow: "0", deny: all },
							{ id: "5000", type: 0, allow: all, deny: permissions([...THREAD_BITS]) },
						],
					},
				],
			},
			roles("gatekeepers"),
		]);
		expect((await notifs.inspect({ roles: [{ name: "gatekeepers" }] })).channels[0]?.access).toEqual({
			view: ["gatekeepers"],
			post: ["gatekeepers"],
		});
	});

	it("names a role it can no longer find by its id", async () => {
		const { notifs } = makeProvisioner([
			{
				body: [
					{
						...text("2001", "c"),
						permission_overwrites: [
							{ id: GUILD, type: 0, allow: "0", deny: permissions(["ViewChannel"]) },
							{ id: "777", type: 0, allow: permissions(["ViewChannel"]), deny: "0" },
						],
					},
				],
			},
			roles("gatekeepers"),
		]);
		expect((await notifs.inspect({ roles: [{ name: "gatekeepers" }] })).channels[0]?.access).toEqual({
			view: ["777"],
			post: "everyone",
		});
	});
});

// ── the server's own settings ──────────────────────────────────────────

describe("DiscordNotifications.ensureServer", () => {
	const guild = (over: Record<string, unknown> = {}) => ({
		body: {
			id: GUILD,
			name: "The Holocron",
			verification_level: 0,
			default_message_notifications: 0,
			explicit_content_filter: 0,
			system_channel_id: null,
			rules_channel_id: null,
			public_updates_channel_id: null,
			features: ["NEWS"],
			preferred_locale: "en-GB",
			description: null,
			...over,
		},
	});
	const chans = {
		body: [text("2001", "welcome"), text("2002", "rules"), text("2003", "community-updates")],
	};
	const settings = {
		verification: "medium",
		defaultNotifications: "mentions",
		contentFilter: "all",
		systemChannel: "Welcome",
		rulesChannel: "rules",
		updatesChannel: "community-updates",
		community: true,
		description: "Where the Holocron is built",
		locale: "en-US",
	} as const;
	const after = {
		verification_level: 2,
		default_message_notifications: 1,
		explicit_content_filter: 2,
		system_channel_id: "2001",
		rules_channel_id: "2002",
		public_updates_channel_id: "2003",
		description: "Where the Holocron is built",
		preferred_locale: "en-US",
		features: ["NEWS", "COMMUNITY"],
	};

	it("changes the ordinary settings in one request and turns community on in a second, keeping its existing features", async () => {
		const { notifs, calls } = makeProvisioner([
			guild(),
			chans,
			guild({ ...after, features: ["NEWS"], public_updates_channel_id: null }),
			guild({ features: ["NEWS"] }), // read again just before the community edit
			guild(after),
		]);
		const out = await notifs.ensureServer(settings);
		expect(out.updated).toEqual([
			"verification",
			"defaultNotifications",
			"contentFilter",
			"systemChannel",
			"rulesChannel",
			"description",
			"locale",
			"updatesChannel",
			"community",
		]);
		const { features, public_updates_channel_id, ...ordinary } = after;
		expect(calls[2]).toMatchObject({ method: "PATCH", url: `${BASE}/guilds/${GUILD}`, body: ordinary });
		expect(calls[2]?.body).not.toHaveProperty("features");
		// the updates channel is refused on its own while community is off, so it goes with the community edit
		expect(calls[2]?.body).not.toHaveProperty("public_updates_channel_id");
		expect(calls[3]).toMatchObject({ method: "GET", url: `${BASE}/guilds/${GUILD}` });
		expect(calls[4]).toMatchObject({
			method: "PATCH",
			url: `${BASE}/guilds/${GUILD}`,
			body: { features, public_updates_channel_id },
		});
	});

	it("sets the updates channel with the ordinary settings when community is already on", async () => {
		const on = { features: ["COMMUNITY"], rules_channel_id: "2002", public_updates_channel_id: null };
		const { notifs, calls } = makeProvisioner([
			guild(on),
			chans,
			guild({ ...on, public_updates_channel_id: "2003" }),
		]);
		expect(await notifs.ensureServer({ community: true, updatesChannel: "community-updates" })).toEqual({
			updated: ["updatesChannel"],
		});
		expect(calls[2]?.body).toEqual({ public_updates_channel_id: "2003" });
	});

	it("fails when the server does not keep the updates channel it was turned on with", async () => {
		const { notifs } = makeProvisioner([
			guild({ features: [] }),
			chans,
			guild({ features: [] }),
			guild({ features: ["COMMUNITY"], public_updates_channel_id: "9999" }),
		]);
		await expect(notifs.ensureServer({ community: true, updatesChannel: "community-updates" })).rejects.toThrow(
			/did not keep community-updates as its updates channel/
		);
	});

	it("refuses, before changing anything, an updates channel while community is off and not being turned on", async () => {
		const { notifs, calls } = makeProvisioner([guild(), chans]);
		await expect(
			notifs.ensureServer({ updatesChannel: "community-updates", verification: "medium" })
		).rejects.toThrow(/`updatesChannel` can only be set while community features are on/);
		expect(calls.map((c) => c.method)).toEqual(["GET", "GET"]);
		const turningOff = makeProvisioner([guild({ features: ["COMMUNITY"] }), chans]);
		await expect(
			turningOff.notifs.ensureServer({ community: false, updatesChannel: "community-updates" })
		).rejects.toThrow(/can only be set while community features are on/);
	});

	it("sends the configured updates channel with the community edit even when it matched at the first look", async () => {
		const { notifs, calls } = makeProvisioner([
			guild({ features: [], public_updates_channel_id: "2003" }), // matches now...
			chans,
			guild({ features: [], public_updates_channel_id: "2003" }),
			guild({ features: ["COMMUNITY"], public_updates_channel_id: "2003" }),
		]);
		expect(await notifs.ensureServer({ community: true, updatesChannel: "community-updates" })).toEqual({
			updated: ["community"],
		});
		// ...but an admin may change it before the edit, so the edit carries it
		expect(calls[3]?.body).toEqual({ features: ["COMMUNITY"], public_updates_channel_id: "2003" });
	});

	it("fails when the server keeps a different updates channel than the one sent, even if it matched before", async () => {
		const { notifs } = makeProvisioner([
			guild({ features: [], public_updates_channel_id: "2003" }),
			chans,
			guild({ features: [] }),
			guild({ features: ["COMMUNITY"], public_updates_channel_id: "9999" }),
		]);
		await expect(notifs.ensureServer({ community: true, updatesChannel: "community-updates" })).rejects.toThrow(
			/did not keep community-updates as its updates channel/
		);
	});

	it("sends the rules and updates channels with the community edit even when they are already set", async () => {
		const set = { rules_channel_id: "2002", public_updates_channel_id: "2003" };
		const { notifs, calls } = makeProvisioner([
			guild({ features: [], ...set }),
			chans,
			guild({ features: [], ...set }), // read again just before the edit
			guild({ features: ["COMMUNITY"], ...set }),
		]);
		// the layout says nothing about the channels: the server's own are sent, so Discord does not answer
		// 400 GUILD_RULES_CHANNEL_REQUIRED
		expect(await notifs.ensureServer({ community: true })).toEqual({ updated: ["community"] });
		expect(calls[3]?.body).toEqual({
			features: ["COMMUNITY"],
			rules_channel_id: "2002",
			public_updates_channel_id: "2003",
		});
	});

	it("sends the rules channel the layout names with the community edit, and checks it stuck", async () => {
		const { notifs, calls } = makeProvisioner([
			guild({ features: [] }),
			chans,
			guild({ features: [], rules_channel_id: "2002" }), // the ordinary edit sets the rules channel first...
			guild({ features: [], rules_channel_id: "2002" }),
			guild({ features: ["COMMUNITY"], rules_channel_id: "2002" }),
		]);
		await notifs.ensureServer({ community: true, rulesChannel: "rules" });
		// ...and the community edit still names it
		expect(calls[4]?.body).toMatchObject({ features: ["COMMUNITY"], rules_channel_id: "2002" });
		const kept = makeProvisioner([
			guild({ features: [], rules_channel_id: "2002" }),
			chans,
			guild({ features: [], rules_channel_id: "2002" }),
			guild({ features: ["COMMUNITY"], rules_channel_id: "2002" }),
		]);
		expect(await kept.notifs.ensureServer({ community: true, rulesChannel: "rules" })).toEqual({
			updated: ["community"],
		});
		const lost = makeProvisioner([
			guild({ features: [], rules_channel_id: "2002" }),
			chans,
			guild({ features: [], rules_channel_id: "2002" }),
			guild({ features: ["COMMUNITY"], rules_channel_id: "9999" }),
		]);
		await expect(lost.notifs.ensureServer({ community: true, rulesChannel: "rules" })).rejects.toThrow(
			/did not keep rules as its rules channel/
		);
	});

	it("sends no rules channel when turning community off", async () => {
		const set = { rules_channel_id: "2002", features: ["COMMUNITY"] };
		const { notifs, calls } = makeProvisioner([guild(set), chans, guild(set), guild({ features: [] })]);
		await notifs.ensureServer({ community: false });
		expect(calls[3]?.body).toEqual({ features: [] });
	});

	it("sends nothing when the server already matches", async () => {
		const { notifs, calls } = makeProvisioner([guild(after), chans]);
		expect(await notifs.ensureServer(settings)).toEqual({ updated: [] });
		expect(calls.map((c) => c.method)).toEqual(["GET", "GET"]);
	});

	it("sends only the fields that differ, and leaves out the ones the layout does not state", async () => {
		const { notifs, calls } = makeProvisioner([guild(after), chans, guild({ ...after, verification_level: 3 })]);
		expect(await notifs.ensureServer({ verification: "high" })).toEqual({ updated: ["verification"] });
		expect(calls[2]?.body).toEqual({ verification_level: 3 });
	});

	it("turns community off by removing it from the features and nothing else", async () => {
		const { notifs, calls } = makeProvisioner([
			guild(after),
			chans,
			guild(after),
			guild({ ...after, features: ["NEWS"] }),
		]);
		expect(await notifs.ensureServer({ community: false })).toEqual({ updated: ["community"] });
		expect(calls[3]?.body).toEqual({ features: ["NEWS"] });
	});

	it("treats a server with no feature list as not community", async () => {
		const { notifs } = makeProvisioner([
			guild({ features: undefined }),
			chans,
			guild({ features: undefined }),
			guild({ features: ["COMMUNITY"] }),
		]);
		expect(await notifs.ensureServer({ community: true })).toEqual({ updated: ["community"] });
	});

	it("names a channel that is not on the server yet", async () => {
		const { notifs } = makeProvisioner([guild(), chans]);
		await expect(notifs.ensureServer({ rulesChannel: "ghost" })).rejects.toThrow(
			/name the channel `ghost`, which does not exist on the server yet/
		);
	});

	it("explains a 403 and links an invite that grants what setup needs", async () => {
		const { notifs } = makeProvisioner([
			guild(),
			chans,
			{ status: 403, body: { message: "Missing Permissions", code: 50013 } },
			bot,
		]);
		const err = await notifs.ensureServer({ verification: "high" }).catch((e: Error) => e);
		expect((err as Error).message).toMatch(/its role lacks Manage Server/);
		const url = new URL((err as Error).message.match(/https:\/\/discord\.com\/oauth2\/authorize\S+/)![0]);
		expect(url.searchParams.get("client_id")).toBe(BOT);
		expect(url.searchParams.get("guild_id")).toBe(GUILD);
		expect(url.searchParams.get("scope")).toBe("bot");
		const bits = BigInt(url.searchParams.get("permissions")!);
		for (const name of [
			"ManageGuild",
			"ManageChannels",
			"ManageRoles",
			"ManageWebhooks",
			"CreatePublicThreads",
			"CreatePrivateThreads",
			"SendMessagesInThreads",
		] as const) {
			expect({ name, held: (bits & BigInt(permissions([name]))) !== 0n }).toEqual({ name, held: true });
		}
	});

	it("lets any other error through", async () => {
		const { notifs } = makeProvisioner([guild(), chans, { status: 500, body: { message: "boom" } }]);
		await expect(notifs.ensureServer({ verification: "high" })).rejects.toThrow(/500/);
	});

	it("fails when a setting does not come back as sent", async () => {
		const { notifs } = makeProvisioner([guild(), chans, guild({ verification_level: 0 })]);
		await expect(notifs.ensureServer({ verification: "high" })).rejects.toThrow(
			/sent verification_level but the server came back different/
		);
	});

	it("fails when community did not switch on, saying what it needs", async () => {
		const { notifs } = makeProvisioner([guild(), chans, guild(), guild({ features: ["NEWS"] })]);
		await expect(notifs.ensureServer({ community: true })).rejects.toThrow(
			/sent the community feature but the server came back different.*rules channel/s
		);
	});

	it("fails when a feature the server had is missing from the reply, as when another admin changed the list meanwhile", async () => {
		const { notifs } = makeProvisioner([
			guild({ features: ["NEWS", "INVITES_DISABLED"] }),
			chans,
			guild({ features: ["NEWS", "INVITES_DISABLED"] }),
			guild({ features: ["NEWS", "COMMUNITY"] }),
		]);
		await expect(notifs.ensureServer({ community: true })).rejects.toThrow(
			/turned community on, but the server no longer has INVITES_DISABLED/
		);
	});

	it("does not treat the features Discord drops by itself when community goes off as lost", async () => {
		const { notifs } = makeProvisioner([
			guild({ features: ["COMMUNITY", "DISCOVERABLE"] }),
			chans,
			guild({ features: ["COMMUNITY", "DISCOVERABLE"] }),
			guild({ features: [] }),
		]);
		expect(await notifs.ensureServer({ community: false })).toEqual({ updated: ["community"] });
	});

	it("explains that community needs Administrator, saying what was already applied, and links an invite for it", async () => {
		const { notifs } = makeProvisioner([
			guild(),
			chans,
			guild({ verification_level: 2 }),
			guild(),
			{ status: 403, body: { message: "Missing Permissions", code: 50013 } },
			bot,
		]);
		const err = (await notifs
			.ensureServer({ verification: "medium", community: true })
			.catch((e: Error) => e)) as Error;
		expect(err.message).toMatch(/^applied verification; but turning community features on was refused/);
		expect(err.message).toMatch(/Enable Community/);
		const url = new URL(err.message.match(/https:\/\/discord\.com\/oauth2\/authorize\S+/)![0]);
		expect(url.searchParams.get("permissions")).toBe("8");
	});

	it("says nothing was applied when community was the only thing to change", async () => {
		const { notifs } = makeProvisioner([
			guild(),
			chans,
			guild(),
			{ status: 403, body: { message: "Missing Permissions" } },
			bot,
		]);
		const err = (await notifs.ensureServer({ community: true }).catch((e: Error) => e)) as Error;
		expect(err.message).toMatch(/^turning community features on was refused/);
	});

	it("turns community off before relaxing the settings Discord refuses to relax while it is on", async () => {
		const on = { features: ["COMMUNITY"], verification_level: 2, explicit_content_filter: 2 };
		const { notifs, calls } = makeProvisioner([
			guild(on),
			chans,
			guild(on),
			guild({ ...on, features: [] }),
			guild({ ...on, features: [], verification_level: 0 }),
		]);
		expect(await notifs.ensureServer({ community: false, verification: "none" })).toEqual({
			updated: ["verification", "community"],
		});
		expect(calls.map((c) => `${c.method} ${JSON.stringify(c.body ?? "")}`).slice(2)).toEqual([
			'GET ""',
			'PATCH {"features":[]}',
			'PATCH {"verification_level":0}',
		]);
	});

	it("builds the community edit from the features as they are now, not as first read", async () => {
		const { notifs, calls } = makeProvisioner([
			guild({ features: ["NEWS"] }),
			chans,
			guild({ features: ["NEWS", "ADDED_MEANWHILE"] }),
			guild({ features: ["NEWS", "ADDED_MEANWHILE", "COMMUNITY"] }),
		]);
		await notifs.ensureServer({ community: true });
		expect(calls[3]?.body).toEqual({ features: ["NEWS", "ADDED_MEANWHILE", "COMMUNITY"] });
	});

	it("tells someone turning community off to do it by hand in the matching place", async () => {
		const { notifs } = makeProvisioner([
			guild({ features: ["COMMUNITY"] }),
			chans,
			guild({ features: ["COMMUNITY"] }),
			{ status: 403, body: { message: "Missing Permissions", code: 50013 } },
			bot,
		]);
		const err = (await notifs.ensureServer({ community: false }).catch((e: Error) => e)) as Error;
		expect(err.message).toMatch(/turning community features off was refused/);
		expect(err.message).toMatch(/Disable Community/);
		expect(err.message).not.toMatch(/Enable Community/);
	});

	it("gives the Administrator explanation for the community edit whichever 403 Discord answers with", async () => {
		for (const body of [
			{ message: "Missing Access", code: 50001 },
			{ message: "Missing Permissions", code: 50013 },
		]) {
			const { notifs } = makeProvisioner([guild(), chans, guild(), { status: 403, body }, bot]);
			await expect(notifs.ensureServer({ community: true })).rejects.toThrow(
				/turning community features on was refused/
			);
		}
	});

	it("does not blame a missing permission for a 403 about access on the ordinary settings", async () => {
		const ordinary = makeProvisioner([
			guild(),
			chans,
			{ status: 403, body: { message: "Missing Access", code: 50001 } },
		]);
		const oErr = (await ordinary.notifs.ensureServer({ verification: "high" }).catch((e: unknown) => e)) as Error;
		expect(oErr).toBeInstanceOf(ProviderApiError);
		expect(oErr.message).not.toMatch(/Administrator|Manage Server/);
	});

	it("quotes what Discord said and suggests checking membership if Holonet already has Administrator", async () => {
		const { notifs } = makeProvisioner([
			guild(),
			chans,
			guild(),
			{ status: 403, body: { message: "Missing Access", code: 50001 } },
			bot,
		]);
		const err = (await notifs.ensureServer({ community: true }).catch((e: Error) => e)) as Error;
		expect(err.message).toMatch(/\(Discord said: .*Missing Access.*50001.*\)/);
		expect(err.message).toMatch(/If Holonet already has Administrator, check that it is still in the server/);
	});

	it("keeps the explanation when the invite link cannot be built, and still says what was applied", async () => {
		const community = makeProvisioner([
			guild(),
			chans,
			guild({ verification_level: 2 }),
			guild(),
			{ status: 403, body: { message: "Missing Permissions", code: 50013 } },
			{ status: 500, body: { message: "no bot user" } },
		]);
		const err = (await community.notifs
			.ensureServer({ verification: "medium", community: true })
			.catch((e: Error) => e)) as Error;
		expect(err.message).toMatch(/^applied verification; but turning community features on was refused/);
		expect(err.message).toMatch(/re-invite Holonet with the Administrator permission/);
		expect(err.message).not.toMatch(/oauth2/);
		const ordinary = makeProvisioner([
			guild(),
			chans,
			{ status: 403, body: { message: "Missing Permissions", code: 50013 } },
			{ status: 500, body: { message: "no bot user" } },
		]);
		const plain = (await ordinary.notifs.ensureServer({ verification: "high" }).catch((e: Error) => e)) as Error;
		expect(plain.message).toMatch(
			/lacks Manage Server\. Re-invite it with the permissions setup needs \(this updates its role in place\)$/
		);
	});

	it("passes any other error from the community edit on as it is", async () => {
		const { notifs } = makeProvisioner([guild(), chans, guild(), { status: 500, body: { message: "boom" } }]);
		await expect(notifs.ensureServer({ community: true })).rejects.toThrow(/500/);
	});

	it("treats a reply with no feature list as community not switched on", async () => {
		const { notifs } = makeProvisioner([guild(), chans, guild(), guild({ features: undefined })]);
		await expect(notifs.ensureServer({ community: true })).rejects.toThrow(/sent the community feature/);
	});
});

describe("DiscordNotifications.validateLayout — server", () => {
	const { notifs } = makeProvisioner([]);

	it("accepts community with a verification above none and the filter on all members", () => {
		expect(
			notifs.validateLayout({ server: { community: true, verification: "low", contentFilter: "all" } })
		).toBeUndefined();
		expect(notifs.validateLayout({ server: { verification: "none" } })).toBeUndefined();
	});

	it("refuses an updates channel together with community: false", () => {
		expect(notifs.validateLayout({ server: { community: false, updatesChannel: "u" } })).toMatch(
			/`updatesChannel` can only be set while community features are on/
		);
		expect(notifs.validateLayout({ server: { updatesChannel: "u" } })).toBeUndefined();
	});

	it("explains what community features need", () => {
		expect(notifs.validateLayout({ server: { community: true, contentFilter: "all" } })).toMatch(
			/verification` of at least `low`/
		);
		expect(
			notifs.validateLayout({ server: { community: true, verification: "none", contentFilter: "all" } })
		).toMatch(/verification` of at least `low`/);
		expect(
			notifs.validateLayout({ server: { community: true, verification: "low", contentFilter: "noRoles" } })
		).toMatch(/contentFilter: "all"/);
	});
});

describe("DiscordNotifications.inspect — server settings", () => {
	const guildBody = {
		id: GUILD,
		name: "The Holocron",
		verification_level: 2,
		default_message_notifications: 1,
		explicit_content_filter: 2,
		system_channel_id: "2001",
		rules_channel_id: "2002",
		public_updates_channel_id: "2003",
		features: ["COMMUNITY"],
		preferred_locale: "en-US",
		description: "Hi",
	};
	const chans = [text("2001", "welcome"), text("2002", "rules"), text("2003", "community-updates")];

	it("reads the settings back in the layout's terms, naming the channels", async () => {
		const { notifs } = makeProvisioner([{ body: chans }, { body: guildBody }]);
		const found = await notifs.inspect({ server: { community: true } });
		expect(found.server).toEqual({
			verification: "medium",
			defaultNotifications: "mentions",
			contentFilter: "all",
			systemChannel: "welcome",
			rulesChannel: "rules",
			updatesChannel: "community-updates",
			community: true,
			description: "Hi",
			locale: "en-US",
		});
	});

	it("leaves out what the server has not set, and names a channel it cannot find by its id", async () => {
		const { notifs } = makeProvisioner([
			{ body: chans },
			{
				body: {
					id: GUILD,
					name: "x",
					verification_level: 9,
					system_channel_id: null,
					rules_channel_id: null,
					public_updates_channel_id: "9999",
					features: undefined,
				},
			},
		]);
		const found = await notifs.inspect({ server: {} });
		expect(found.server).toEqual({ updatesChannel: "9999", community: false });
	});

	it("reads a server with nothing set as just 'not community'", async () => {
		const { notifs } = makeProvisioner([{ body: chans }, { body: { id: GUILD, name: "x", features: [] } }]);
		expect((await notifs.inspect({ server: {} })).server).toEqual({ community: false });
	});

	it("reports a failed read as serverError and keeps the rest", async () => {
		const { notifs } = makeProvisioner([{ body: chans }, { status: 500, body: { message: "boom" } }]);
		const found = await notifs.inspect({ server: {} });
		expect(found.server).toBeUndefined();
		expect(found.serverError).toMatch(/500/);
		expect(found.channels).toHaveLength(3);
	});

	it("does not read the server at all when the layout declares no server section", async () => {
		const { notifs, calls } = makeProvisioner([{ body: chans }]);
		const found = await notifs.inspect({});
		expect(found.server).toBeUndefined();
		// Only the bot's own permission read, which comes after the channels, asks for the guild.
		expect(calls.map((c) => c.url)).toEqual([
			`${BASE}/guilds/${GUILD}/channels`,
			`${BASE}/users/@me`,
			`${BASE}/guilds/${GUILD}`,
		]);
	});
});

describe("DiscordNotifications — server settings, review fixes", () => {
	const guild = (over: Record<string, unknown> = {}) => ({
		body: { id: GUILD, name: "x", verification_level: 0, features: [], description: null, ...over },
	});
	const chans = { body: [text("2001", "welcome"), text("2002", "welcome", "1001")] };

	it("refuses a server id that is not digits, so it can never carry URL parameters into the invite link", async () => {
		const { notifs } = makeProvisioner([], { guildId: "123&client_id=999" });
		await expect(notifs.preflight({ server: { verification: "low" } })).rejects.toThrow(
			/is not a Discord server id \(digits only\)/
		);
	});

	it("builds the invite link with each parameter encoded", async () => {
		const { notifs } = makeProvisioner([
			{ status: 403, body: { message: "Missing Permissions", code: 50013 } },
			bot,
		]);
		const err = (await notifs.preflight({ server: { verification: "low" } }).catch((e: Error) => e)) as Error;
		const url = new URL(err.message.match(/https:\/\/discord\.com\/oauth2\/authorize\S+/)![0]);
		expect([...url.searchParams.keys()]).toEqual(["client_id", "scope", "permissions", "guild_id"]);
	});

	it("preflight: an empty edit proves Manage Server, and does nothing without a server section", async () => {
		const { notifs, calls } = makeProvisioner([guild()]);
		await notifs.preflight({ server: { verification: "low" } });
		expect(calls[0]).toMatchObject({ method: "PATCH", url: `${BASE}/guilds/${GUILD}`, body: {} });
		const none = makeProvisioner([]);
		await none.notifs.preflight({});
		expect(none.calls).toHaveLength(0);
	});

	it("preflight: explains a 403 with the invite link, and passes any other error on", async () => {
		const denied = makeProvisioner([{ status: 403, body: { message: "Missing Permissions" } }, bot]);
		await expect(denied.notifs.preflight({ server: {} })).rejects.toThrow(
			/lacks Manage Server.*oauth2\/authorize/s
		);
		const broken = makeProvisioner([{ status: 500, body: { message: "boom" } }]);
		await expect(broken.notifs.preflight({ server: {} })).rejects.toThrow(/500/);
	});

	it("rejects a value that is not one of the choices, instead of treating it as left out", async () => {
		const typo = makeProvisioner([guild(), chans]);
		await expect(typo.notifs.ensureServer({ verification: "medum" as never })).rejects.toThrow(
			/unknown value "medum"; use one of none, low, medium, high, highest/
		);
		const inherited = makeProvisioner([guild(), chans]);
		await expect(inherited.notifs.ensureServer({ contentFilter: "toString" as never })).rejects.toThrow(
			/unknown value/
		);
		const { notifs } = makeProvisioner([]);
		expect(notifs.validateLayout({ server: { verification: "medum" as never } })).toMatch(
			/`verification` is "medum"; use one of/
		);
		expect(notifs.validateLayout({ server: { defaultNotifications: "none" as never } })).toMatch(
			/`defaultNotifications`/
		);
		expect(notifs.validateLayout({ server: { contentFilter: "some" as never } })).toMatch(/`contentFilter`/);
	});

	it("rejects a locale Discord does not accept, and accepts the ones it does", () => {
		const { notifs } = makeProvisioner([]);
		expect(notifs.validateLayout({ server: { locale: "english" } })).toMatch(/not a locale Discord accepts/);
		for (const locale of ["en-US", "en-GB", "de", "pt-BR", "zh-TW"]) {
			expect(notifs.validateLayout({ server: { locale } })).toBeUndefined();
		}
	});

	it("will not pick between two channels with the name a setting uses", async () => {
		const { notifs } = makeProvisioner([guild(), chans]);
		await expect(notifs.ensureServer({ systemChannel: "welcome" })).rejects.toThrow(
			/2 channels have that name \(ids 2001, 2002\)/
		);
	});

	it("accepts an announcement channel for a setting, and ignores a category that shares its name", async () => {
		const channels = {
			body: [category("1001", "news"), { id: "2005", name: "news", type: ChannelType.Announcement }],
		};
		const { notifs, calls } = makeProvisioner([guild(), channels, guild({ system_channel_id: "2005" })]);
		expect(await notifs.ensureServer({ systemChannel: "news" })).toEqual({ updated: ["systemChannel"] });
		expect(calls[2]?.body).toEqual({ system_channel_id: "2005" });
	});

	it("reads an empty description as set to empty, not as missing", async () => {
		const { notifs } = makeProvisioner([{ body: [text("2001", "a")] }, guild({ description: "" })]);
		expect((await notifs.inspect({ server: {} })).server).toEqual({
			verification: "none",
			community: false,
			description: "",
		});
	});

	it("treats an empty description and none as the same, so clearing it settles", async () => {
		const settled = makeProvisioner([guild({ description: null }), { body: [] }]);
		expect(await settled.notifs.ensureServer({ description: "" })).toEqual({ updated: [] });
		const clearing = makeProvisioner([guild({ description: "old" }), { body: [] }, guild({ description: null })]);
		expect(await clearing.notifs.ensureServer({ description: "" })).toEqual({ updated: ["description"] });
	});
});

// ── welcome screen and onboarding ──────────────────────────────────────

describe("DiscordNotifications — a forum is not a channel for pins or the server's own settings", () => {
	const forumOnly = { body: [{ id: "2003", name: "ideas", type: ChannelType.Forum }] };

	it("refuses to pin in a forum", async () => {
		const { notifs } = makeProvisioner([forumOnly]);
		await expect(notifs.ensurePinned([{ channel: "ideas", content: "x" }])).rejects.toThrow(
			/pinned messages name the channel `ideas`, which does not exist on the server yet/
		);
	});
});

describe("DiscordNotifications.ensureWelcome", () => {
	const chans = { body: [text("2001", "rules"), text("2002", "dev")] };
	const guild = (features: string[] = ["COMMUNITY", "WELCOME_SCREEN_ENABLED"]) => ({
		body: { id: GUILD, name: "x", features },
	});
	const screen = (over: Record<string, unknown> = {}) => ({
		body: {
			description: "Hello",
			welcome_channels: [
				{ channel_id: "2001", description: "Be kind", emoji_id: null, emoji_name: "📜" },
				{ channel_id: "2002", description: "Build", emoji_id: null, emoji_name: null },
			],
			...over,
		},
	});
	const wanted = {
		description: "Hello",
		channels: [
			{ channel: "Rules", description: "Be kind", emoji: "📜" },
			{ channel: "dev", description: "Build" },
		],
	};

	it("features a forum channel by name, as it does a text channel", async () => {
		const forum = { id: "2003", name: "ideas", type: ChannelType.Forum };
		const withForum = screen({
			welcome_channels: [{ channel_id: "2003", description: "Ideas", emoji_id: null, emoji_name: null }],
		});
		const { notifs, calls } = makeProvisioner([{ body: [...chans.body, forum] }, guild(), withForum]);

		expect(
			await notifs.ensureWelcome({ description: "Hello", channels: [{ channel: "ideas", description: "Ideas" }] })
		).toEqual({
			updated: [],
		});
		expect(calls.map((c) => c.method)).toEqual(["GET", "GET", "GET"]);
	});

	it("sends nothing when the screen already matches", async () => {
		const { notifs, calls } = makeProvisioner([chans, guild(), screen()]);
		expect(await notifs.ensureWelcome(wanted)).toEqual({ updated: [] });
		expect(calls.map((c) => c.method)).toEqual(["GET", "GET", "GET"]);
	});

	it("sets the text, the channels and the switch, and says which changed", async () => {
		const { notifs, calls } = makeProvisioner([
			chans,
			guild(["COMMUNITY"]),
			screen({ description: null, welcome_channels: [] }),
			screen(),
			guild(),
		]);
		expect(await notifs.ensureWelcome(wanted)).toEqual({ updated: ["enabled", "description", "channels"] });
		expect(calls[3]).toMatchObject({
			method: "PATCH",
			url: `${BASE}/guilds/${GUILD}/welcome-screen`,
			body: {
				enabled: true,
				description: "Hello",
				welcome_channels: [
					{ channel_id: "2001", description: "Be kind", emoji_name: "📜", emoji_id: null },
					{ channel_id: "2002", description: "Build", emoji_name: null, emoji_id: null },
				],
			},
		});
	});

	it("treats a server with no feature list as having the screen off, and accepts a reply with no description", async () => {
		const noFeatures = makeProvisioner([
			chans,
			{ body: { id: GUILD, name: "x" } },
			screen({ description: "Hello" }),
		]);
		expect(await noFeatures.notifs.ensureWelcome({ ...wanted, enabled: false })).toEqual({ updated: [] });
		const cleared = makeProvisioner([
			chans,
			guild(),
			screen({ description: "Old" }),
			screen({ description: null }),
			guild(),
		]);
		expect(await cleared.notifs.ensureWelcome({ ...wanted, description: "" })).toEqual({
			updated: ["description"],
		});
	});

	it("turns the screen off when the layout says so", async () => {
		const { notifs, calls } = makeProvisioner([chans, guild(), screen(), screen(), guild(["COMMUNITY"])]);
		expect(await notifs.ensureWelcome({ ...wanted, enabled: false })).toEqual({ updated: ["enabled"] });
		expect(calls[3]?.body).toMatchObject({ enabled: false });
	});

	it("fails when the switch did not take, whichever way it was meant to go", async () => {
		const stillOn = makeProvisioner([chans, guild(), screen(), screen(), guild()]);
		await expect(stillOn.notifs.ensureWelcome({ ...wanted, enabled: false })).rejects.toThrow(
			/still on -- Discord may have refused the switch/
		);
		const stillOff = makeProvisioner([
			chans,
			guild(["COMMUNITY"]),
			screen(),
			screen(),
			{ body: { id: GUILD, name: "x" } },
		]);
		await expect(stillOff.notifs.ensureWelcome(wanted)).rejects.toThrow(/still off/);
	});

	it("sees a custom emoji the layout does not name, and replaces it", async () => {
		const custom = screen({
			welcome_channels: [
				{ channel_id: "2001", description: "Be kind", emoji_id: "99", emoji_name: null },
				{ channel_id: "2002", description: "Build", emoji_id: null, emoji_name: null },
			],
		});
		const noEmoji = { ...wanted, channels: [{ channel: "Rules", description: "Be kind" }, wanted.channels[1]!] };
		const { notifs } = makeProvisioner([
			chans,
			guild(),
			custom,
			screen({
				welcome_channels: [
					{ channel_id: "2001", description: "Be kind", emoji_id: null, emoji_name: null },
					{ channel_id: "2002", description: "Build", emoji_id: null, emoji_name: null },
				],
			}),
			guild(),
		]);
		expect(await notifs.ensureWelcome(noEmoji)).toEqual({ updated: ["channels"] });
	});

	it("treats a server that never had a welcome screen as having an empty one, and sets it", async () => {
		const never = { status: 404, body: { message: "Unknown Guild Welcome Screen", code: 10069 } };
		const { notifs, calls } = makeProvisioner([chans, guild(), never, screen(), guild()]);
		expect(await notifs.ensureWelcome(wanted)).toEqual({ updated: ["description", "channels"] });
		expect(calls[3]).toMatchObject({
			method: "PATCH",
			url: `${BASE}/guilds/${GUILD}/welcome-screen`,
			body: { description: "Hello", welcome_channels: [{ channel_id: "2001" }, { channel_id: "2002" }] },
		});
	});

	it("does not take a 404 that only mentions the number, or has no JSON body, for the missing screen", async () => {
		const mentions = makeProvisioner([
			chans,
			guild(),
			{ status: 404, body: { message: "see 10069", code: 10004 } },
		]);
		await expect(mentions.notifs.ensureWelcome(wanted)).rejects.toThrow(/404/);
		const plain = makeProvisioner([chans, guild(), { status: 404, text: "<html>not json 10069</html>" }]);
		await expect(plain.notifs.ensureWelcome(wanted)).rejects.toThrow(/404/);
	});

	it("passes on a 404 that is not the missing screen", async () => {
		const other = makeProvisioner([
			chans,
			guild(),
			{ status: 404, body: { message: "Unknown Guild", code: 10004 } },
		]);
		await expect(other.notifs.ensureWelcome(wanted)).rejects.toThrow(/404/);
	});

	it("treats a screen with no channel list as having none", async () => {
		const { notifs } = makeProvisioner([
			chans,
			guild(),
			screen({ welcome_channels: undefined }),
			screen(),
			guild(),
		]);
		expect(await notifs.ensureWelcome(wanted)).toEqual({ updated: ["channels"] });
	});

	it("fails when the screen that comes back is not what was sent", async () => {
		const different = makeProvisioner([
			chans,
			guild(),
			screen({ description: "Old" }),
			screen({ description: "Old" }),
		]);
		await expect(different.notifs.ensureWelcome(wanted)).rejects.toThrow(/came back different/);
		const channelsOnly = makeProvisioner([
			chans,
			guild(),
			screen({ welcome_channels: [] }),
			screen({ welcome_channels: [] }),
		]);
		await expect(channelsOnly.notifs.ensureWelcome(wanted)).rejects.toThrow(/came back different/);
		const noList = makeProvisioner([
			chans,
			guild(),
			screen({ description: null }),
			screen({ welcome_channels: undefined }),
		]);
		await expect(noList.notifs.ensureWelcome(wanted)).rejects.toThrow(/came back different/);
	});

	it("explains a 403 on reading or writing, and passes other errors on", async () => {
		const read = makeProvisioner([
			chans,
			guild(),
			{ status: 403, body: { message: "Missing Access", code: 50001 } },
		]);
		await expect(read.notifs.ensureWelcome(wanted)).rejects.toThrow(
			/not allowed to change the welcome screen \(Discord said: .*50001.*\)\. It needs Manage Server, and the server needs community/
		);
		const write = makeProvisioner([
			chans,
			guild(),
			screen({ description: "Old" }),
			{ status: 403, body: { message: "Missing Permissions" } },
		]);
		await expect(write.notifs.ensureWelcome(wanted)).rejects.toThrow(/not allowed to change the welcome screen/);
		const other = makeProvisioner([chans, guild(), screen({ description: "Old" }), { status: 500, body: {} }]);
		await expect(other.notifs.ensureWelcome(wanted)).rejects.toThrow(/500/);
	});

	it("names a channel that is not on the server", async () => {
		const { notifs } = makeProvisioner([chans]);
		await expect(
			notifs.ensureWelcome({ description: "x", channels: [{ channel: "ghost", description: "y" }] })
		).rejects.toThrow(/the welcome screen name the channel `ghost`, which does not exist/);
	});
});

describe("DiscordNotifications.ensureOnboarding", () => {
	const chans = { body: [text("2001", "rules"), text("2002", "dev"), text("2003", "ideas")] };
	const prompt = (over: Record<string, unknown> = {}) => ({
		id: "p1",
		type: 0,
		title: "What brings you here?",
		single_select: false,
		required: false,
		in_onboarding: true,
		options: [
			{
				id: "o1",
				title: "Building",
				description: null,
				channel_ids: ["2003", "2002"],
				role_ids: ["5000"],
				emoji: { id: null, name: "🛠️" },
			},
		],
		...over,
	});
	const onboarding = (over: Record<string, unknown> = {}) => ({
		body: {
			guild_id: GUILD,
			enabled: false,
			mode: 0,
			default_channel_ids: ["2001", "2002"],
			prompts: [prompt()],
			...over,
		},
	});
	const wanted = {
		defaultChannels: ["dev", "Rules"],
		prompts: [
			{
				title: "What brings you here?",
				options: [{ title: "Building", emoji: "🛠️", channels: ["ideas", "DEV"], roles: ["readers"] }],
			},
		],
	};

	it("takes a forum channel as a default channel and as an answer's channel", async () => {
		const forum = { id: "2003", name: "ideas", type: ChannelType.Forum };
		const withForum = { body: [text("2001", "rules"), text("2002", "dev"), forum] };
		const { notifs, calls } = makeProvisioner([
			withForum,
			roles("Readers"),
			onboarding({ default_channel_ids: ["2003", "2002"] }),
		]);

		expect(await notifs.ensureOnboarding({ ...wanted, defaultChannels: ["ideas", "dev"] })).toEqual({
			updated: [],
		});
		expect(calls.map((c) => c.method)).toEqual(["GET", "GET", "GET"]);
	});

	it("sends nothing when onboarding already matches, whatever the order or the ids", async () => {
		const { notifs, calls } = makeProvisioner([chans, roles("Readers"), onboarding()]);
		expect(await notifs.ensureOnboarding(wanted)).toEqual({ updated: [] });
		expect(calls.map((c) => c.method)).toEqual(["GET", "GET", "GET"]);
	});

	it("replaces a question that is hidden or of another type, though its text matches", async () => {
		for (const over of [{ in_onboarding: false }, { type: 1 }]) {
			const { notifs } = makeProvisioner([
				chans,
				roles("Readers"),
				onboarding({ prompts: [prompt(over)] }),
				onboarding(),
			]);
			expect(await notifs.ensureOnboarding(wanted)).toEqual({ updated: ["prompts"] });
		}
	});

	it("gives a new question and answer an id, and keeps the ones the server has", async () => {
		const fresh = makeProvisioner([chans, roles("Readers"), onboarding({ prompts: [] }), onboarding()]);
		await fresh.notifs.ensureOnboarding(wanted);
		const sent = (fresh.calls[3]?.body as { prompts: Array<{ id: string; options: Array<{ id: string }> }> })
			.prompts[0]!;
		expect(sent.id).toMatch(/^\d{15,}$/);
		expect(sent.options[0]!.id).toMatch(/^\d{15,}$/);
		expect(sent.options[0]!.id).not.toBe(sent.id);
		const kept = makeProvisioner([
			chans,
			roles("Readers"),
			onboarding({ prompts: [prompt({ required: true })] }),
			onboarding(),
		]);
		await kept.notifs.ensureOnboarding(wanted);
		const again = (kept.calls[3]?.body as { prompts: Array<{ id: string; options: Array<{ id: string }> }> })
			.prompts[0]!;
		expect(again.id).toBe("p1");
		expect(again.options[0]!.id).toBe("o1");
	});

	it("gives a repeated question or answer title a new id rather than a second copy of the old one", async () => {
		const twice = {
			title: "What brings you here?",
			options: [
				{ title: "Building", roles: ["readers"] },
				{ title: "Building", roles: ["readers"] },
			],
		};
		const { notifs, calls } = makeProvisioner([
			chans,
			roles("Readers"),
			onboarding({ prompts: [prompt({ required: true })] }),
			onboarding(),
		]);
		await notifs.ensureOnboarding({ prompts: [twice, twice] }).catch(() => undefined);
		const sent = (calls[3]?.body as { prompts: Array<{ id: string; options: Array<{ id: string }> }> }).prompts;
		const ids = sent.flatMap((p) => [p.id, ...p.options.map((o) => o.id)]);
		expect(new Set(ids).size).toBe(ids.length);
		expect(sent[0]!.id).toBe("p1");
		expect(sent[0]!.options[0]!.id).toBe("o1");
	});

	it("replaces the questions and says so, sending the options with their channel and role ids", async () => {
		const changed = prompt({ title: "Something else" });
		const { notifs, calls } = makeProvisioner([
			chans,
			roles("Readers"),
			onboarding({ prompts: [changed] }),
			onboarding(),
		]);
		expect(await notifs.ensureOnboarding(wanted)).toEqual({ updated: ["prompts"] });
		expect(calls[3]).toMatchObject({
			method: "PUT",
			url: `${BASE}/guilds/${GUILD}/onboarding`,
			body: {
				enabled: false,
				mode: 0,
				default_channel_ids: ["2002", "2001"],
				prompts: [
					{
						type: 0,
						title: "What brings you here?",
						single_select: false,
						required: false,
						in_onboarding: true,
						options: [
							{
								title: "Building",
								description: null,
								channel_ids: ["2003", "2002"],
								role_ids: ["5000"],
								emoji_name: "🛠️",
							},
						],
					},
				],
			},
		});
	});

	it("changes the default channels and the switch without touching the questions it was not given", async () => {
		const { notifs, calls } = makeProvisioner([
			chans,
			onboarding({ default_channel_ids: ["2001"] }),
			onboarding({ enabled: true, default_channel_ids: ["2002", "2001"] }),
		]);
		expect(await notifs.ensureOnboarding({ enabled: true, defaultChannels: ["dev", "rules"] })).toEqual({
			updated: ["enabled", "defaultChannels"],
		});
		expect(calls[2]?.body).toMatchObject({
			enabled: true,
			prompts: [{ id: "p1", title: "What brings you here?" }],
		});
	});

	it("leaves everything alone that the layout does not state", async () => {
		const { notifs, calls } = makeProvisioner([chans, onboarding()]);
		expect(await notifs.ensureOnboarding({})).toEqual({ updated: [] });
		expect(calls).toHaveLength(2);
	});

	it("keeps the mode the server has, and uses 0 when it reports none", async () => {
		const withMode = makeProvisioner([chans, onboarding({ mode: 1 }), onboarding({ mode: 1, enabled: true })]);
		await withMode.notifs.ensureOnboarding({ enabled: true });
		expect(withMode.calls[2]?.body).toMatchObject({ mode: 1 });
		const noMode = makeProvisioner([chans, onboarding({ mode: undefined }), onboarding({ enabled: true })]);
		await noMode.notifs.ensureOnboarding({ enabled: true });
		expect(noMode.calls[2]?.body).toMatchObject({ mode: 0 });
	});

	it("compares a missing description with an empty one, and an emoji given either way", async () => {
		const server = onboarding({
			prompts: [
				prompt({
					options: [
						{ title: "A", description: "", channel_ids: [], role_ids: [], emoji_name: "🛠️" },
						{ title: "B", channel_ids: undefined, role_ids: undefined },
					],
				}),
			],
		});
		const { notifs } = makeProvisioner([chans, server]);
		expect(
			await notifs.ensureOnboarding({
				prompts: [
					{
						title: "What brings you here?",
						options: [{ title: "A", emoji: "🛠️" }, { title: "B" }],
					},
				],
			})
		).toEqual({ updated: [] });
	});

	it("fails when onboarding that comes back is not what was sent", async () => {
		for (const back of [
			onboarding({ enabled: false }),
			onboarding({ default_channel_ids: ["2003"], enabled: true }),
			onboarding({ prompts: [], enabled: true }),
		]) {
			const { notifs } = makeProvisioner([chans, onboarding({ default_channel_ids: [] }), back]);
			await expect(
				notifs.ensureOnboarding({
					enabled: true,
					defaultChannels: ["dev", "rules"],
				})
			).rejects.toThrow(/sent onboarding but it came back different/);
		}
	});

	it("explains a 403, and passes other errors on", async () => {
		const read = makeProvisioner([chans, { status: 403, body: { message: "Missing Access", code: 50001 } }]);
		await expect(read.notifs.ensureOnboarding({ enabled: true })).rejects.toThrow(
			/not allowed to change onboarding.*It needs Manage Server, and the server needs community/s
		);
		const write = makeProvisioner([chans, onboarding(), { status: 403, body: { message: "Missing Permissions" } }]);
		await expect(write.notifs.ensureOnboarding({ enabled: true })).rejects.toThrow(
			/not allowed to change onboarding/
		);
		const other = makeProvisioner([chans, onboarding(), { status: 500, body: {} }]);
		await expect(other.notifs.ensureOnboarding({ enabled: true })).rejects.toThrow(/500/);
	});

	it("names a channel or a role that is not on the server, or that two share", async () => {
		const ghostChannel = makeProvisioner([chans]);
		await expect(ghostChannel.notifs.ensureOnboarding({ defaultChannels: ["ghost"] })).rejects.toThrow(
			/onboarding name the channel `ghost`/
		);
		const ghostRole = makeProvisioner([chans, roles("Other"), onboarding()]);
		await expect(
			ghostRole.notifs.ensureOnboarding({
				prompts: [{ title: "Q", options: [{ title: "O", roles: ["readers"] }] }],
			})
		).rejects.toThrow(/onboarding names the role `readers`, which does not exist/);
		const twice = makeProvisioner([chans, roles("Readers", "readers"), onboarding()]);
		await expect(
			twice.notifs.ensureOnboarding({ prompts: [{ title: "Q", options: [{ title: "O", roles: ["readers"] }] }] })
		).rejects.toThrow(/2 roles have that name/);
	});
});

describe("DiscordNotifications — reading the welcome screen and onboarding back", () => {
	const chans = { body: [text("2001", "rules"), text("2002", "dev")] };

	it("reads the welcome screen in the layout's terms", async () => {
		const { notifs } = makeProvisioner([
			chans,
			{ body: { id: GUILD, name: "x", features: ["WELCOME_SCREEN_ENABLED"] } },
			{
				body: {
					description: null,
					welcome_channels: [
						{ channel_id: "2001", description: "Be kind", emoji_name: "📜" },
						{ channel_id: "9999", description: "Gone", emoji_name: null },
					],
				},
			},
		]);
		const found = await notifs.inspect({ welcome: { description: "x", channels: [] } });
		expect(found.welcome).toEqual({
			enabled: true,
			description: "",
			channels: [
				{ channel: "rules", description: "Be kind", emoji: "📜" },
				{ channel: "9999", description: "Gone" },
			],
		});
	});

	it("reads a welcome screen with no channel list, on a server with no features, as off and empty", async () => {
		const { notifs } = makeProvisioner([
			chans,
			{ body: { id: GUILD, name: "x" } },
			{ body: { description: "Hi" } },
		]);
		const found = await notifs.inspect({ welcome: { description: "x", channels: [] } });
		expect(found.welcome).toEqual({ enabled: false, description: "Hi", channels: [] });
	});

	it("reads onboarding in the layout's terms, naming channels and roles", async () => {
		const { notifs } = makeProvisioner([
			chans,
			roles("Readers"),
			{
				body: {
					enabled: true,
					default_channel_ids: ["2001", "7777"],
					prompts: [
						{
							title: "Q",
							single_select: true,
							required: true,
							options: [
								{
									title: "A",
									description: "About A",
									emoji: { name: "🛠️" },
									channel_ids: ["2002"],
									role_ids: ["5000", "8888"],
								},
								{ title: "B", emoji_name: "🚀" },
								{ title: "C" },
							],
						},
					],
				},
			},
		]);
		const found = await notifs.inspect({
			roles: [{ name: "Readers" }],
			onboarding: { prompts: [] },
		});
		expect(found.onboarding).toEqual({
			enabled: true,
			defaultChannels: ["rules", "7777"],
			prompts: [
				{
					title: "Q",
					singleSelect: true,
					required: true,
					options: [
						{
							title: "A",
							description: "About A",
							emoji: "🛠️",
							channels: ["dev"],
							roles: ["Readers", "8888"],
						},
						{ title: "B", emoji: "🚀", channels: [], roles: [] },
						{ title: "C", channels: [], roles: [] },
					],
				},
			],
		});
	});

	it("reports a failed read of either on its own, and keeps the rest", async () => {
		const { notifs } = makeProvisioner([
			chans,
			{ status: 500, body: { message: "boom" } },
			{ status: 500, body: { message: "boom" } },
		]);
		const found = await notifs.inspect({
			welcome: { description: "x", channels: [] },
			onboarding: {},
		});
		expect(found.welcome).toBeUndefined();
		expect(found.welcomeError).toMatch(/500/);
		expect(found.onboarding).toBeUndefined();
		expect(found.onboardingError).toMatch(/500/);
		expect(found.channels).toHaveLength(2);
	});

	it("reads neither unless the layout declares it", async () => {
		const { notifs, calls } = makeProvisioner([chans]);
		const found = await notifs.inspect({});
		expect(found.welcome).toBeUndefined();
		expect(found.onboarding).toBeUndefined();
		expect(calls.some((c) => /welcome-screen|onboarding/.test(c.url))).toBe(false);
	});
});

describe("DiscordNotifications.validateLayout — welcome screen", () => {
	const { notifs } = makeProvisioner([]);
	const w = (over: Record<string, unknown>) => ({
		welcome: { description: "ok", channels: [{ channel: "a", description: "ok" }], ...over },
	});

	it("accepts a screen within Discord's limits", () => {
		expect(notifs.validateLayout(w({ description: "x".repeat(140) }) as never)).toBeUndefined();
	});

	it("names a text that is too long, too many channels, or a channel text that is too long", () => {
		expect(notifs.validateLayout(w({ description: "x".repeat(141) }) as never)).toMatch(
			/welcome: `description` is 141 characters; Discord allows up to 140/
		);
		const six = Array.from({ length: 6 }, (_, i) => ({ channel: `c${i}`, description: "ok" }));
		expect(notifs.validateLayout(w({ channels: six }) as never)).toMatch(/6 channels; Discord allows up to 5/);
		expect(
			notifs.validateLayout(w({ channels: [{ channel: "a", description: "y".repeat(51) }] }) as never)
		).toMatch(/the description of `a` is 51 characters; Discord allows up to 50/);
	});

	it("names more onboarding questions than Discord allows", () => {
		const q = (i: number) => ({ title: `Q${i}`, options: [] });
		const five = { onboarding: { prompts: [1, 2, 3, 4, 5].map(q) } };
		expect(notifs.validateLayout(five as never)).toBeUndefined();
		expect(notifs.validateLayout({ onboarding: { prompts: [1, 2, 3, 4, 5, 6].map(q) } } as never)).toMatch(
			/onboarding: 6 questions; Discord allows up to 5/
		);
	});
});

// ── bot application and @everyone ──────────────────────────────────────

describe("DiscordNotifications.ensureEveryone", () => {
	const everyoneRole = (names: Parameters<typeof permissions>[0]) => ({
		body: [{ id: GUILD, name: "@everyone", color: 0, mentionable: false, permissions: permissions(names) }],
	});

	it("sends nothing when the bits are already as asked", async () => {
		const { notifs, calls } = makeProvisioner([everyoneRole(["ViewChannel"])]);
		expect(await notifs.ensureEveryone({ allow: ["ViewChannel"], deny: ["MentionEveryone"] })).toEqual({
			updated: [],
		});
		expect(calls).toHaveLength(1);
	});

	it("changes only the named bits, and says which", async () => {
		const have = ["ViewChannel", "MentionEveryone", "SendMessages"] as const;
		const want = permissions(["ViewChannel", "SendMessages", "AddReactions"]);
		const { notifs, calls } = makeProvisioner([
			everyoneRole([...have]),
			{ body: { id: GUILD, permissions: want } },
		]);
		expect(await notifs.ensureEveryone({ allow: ["AddReactions"], deny: ["MentionEveryone"] })).toEqual({
			updated: ["AddReactions", "MentionEveryone"],
		});
		expect(calls[1]).toMatchObject({
			method: "PATCH",
			url: `${BASE}/guilds/${GUILD}/roles/${GUILD}`,
			body: { permissions: want },
		});
	});

	it("works with only a deny list, and with only an allow list", async () => {
		const deny = makeProvisioner([everyoneRole(["MentionEveryone"]), { body: { id: GUILD, permissions: "0" } }]);
		expect(await deny.notifs.ensureEveryone({ deny: ["MentionEveryone"] })).toEqual({
			updated: ["MentionEveryone"],
		});
		const allow = makeProvisioner([
			everyoneRole([]),
			{ body: { id: GUILD, permissions: permissions(["ViewChannel"]) } },
		]);
		expect(await allow.notifs.ensureEveryone({ allow: ["ViewChannel"] })).toEqual({ updated: ["ViewChannel"] });
	});

	it("fails when what comes back is not what was sent", async () => {
		const { notifs } = makeProvisioner([
			everyoneRole(["MentionEveryone"]),
			{ body: { id: GUILD, permissions: permissions(["MentionEveryone"]) } },
		]);
		await expect(notifs.ensureEveryone({ deny: ["MentionEveryone"] })).rejects.toThrow(/came back different/);
	});

	it("fails when the server has no @everyone role to change", async () => {
		const none = makeProvisioner([
			{ body: [{ id: "1", name: "x", color: 0, mentionable: false, permissions: "0" }] },
		]);
		await expect(none.notifs.ensureEveryone({ deny: ["MentionEveryone"] })).rejects.toThrow(/no @everyone role/);
		const unreported = makeProvisioner([
			{ body: [{ id: GUILD, name: "@everyone", color: 0, mentionable: false }] },
		]);
		await expect(unreported.notifs.ensureEveryone({ deny: ["MentionEveryone"] })).rejects.toThrow(
			/no @everyone role/
		);
	});
});

describe("DiscordNotifications.ensureApplication", () => {
	const PERMS = permissions(["ManageRoles", "ViewChannel"]);
	const app = (over: Record<string, unknown> = {}) => ({
		body: {
			id: "9",
			name: "holonet",
			description: "Posts things",
			tags: ["automation", "github"],
			install_params: { scopes: ["bot"], permissions: PERMS },
			terms_of_service_url: "https://x.test/terms",
			privacy_policy_url: "https://x.test/privacy",
			role_connections_verification_url: "https://x.test/roles",
			...over,
		},
	});
	const wanted = {
		description: "Posts things",
		tags: ["GitHub", "automation"],
		install: { scopes: ["bot"], permissions: ["ViewChannel", "ManageRoles"] },
		termsUrl: "https://x.test/terms",
		privacyUrl: "https://x.test/privacy",
		roleConnectionsUrl: "https://x.test/roles",
	};

	it("sends nothing when the application already matches, whatever the order of tags or permissions", async () => {
		const { notifs, calls } = makeProvisioner([app()]);
		expect(await notifs.ensureApplication(wanted)).toEqual({ updated: [] });
		expect(calls).toHaveLength(1);
	});

	it("switches the Server Members Intent on through the flags, keeping the other bits, and verifies it stuck", async () => {
		const { notifs, calls } = makeProvisioner([app({ flags: 64 }), app({ flags: 64 | 32768 })]);
		expect(await notifs.ensureApplication({ intents: { members: true } })).toEqual({ updated: ["intents"] });
		expect(calls[1]).toMatchObject({ method: "PATCH", body: { flags: 64 | 32768 } });
	});

	it("switches it off by clearing the toggle bit only, and leaves it alone when it already matches", async () => {
		const off = makeProvisioner([app({ flags: 64 | 32768 }), app({ flags: 64 })]);
		expect((await off.notifs.ensureApplication({ intents: { members: false } })).updated).toEqual(["intents"]);
		expect(off.calls[1]).toMatchObject({ body: { flags: 64 } });
		const already = makeProvisioner([app({ flags: 32768 })]);
		expect(await already.notifs.ensureApplication({ intents: { members: true } })).toEqual({ updated: [] });
		const verified = makeProvisioner([app({ flags: 16384 })]);
		expect(await verified.notifs.ensureApplication({ intents: { members: true } })).toEqual({ updated: [] });
		expect(already.calls).toHaveLength(1);
	});

	it("switches the Message Content Intent on through bit 19, keeping the members bit and the others", async () => {
		const { notifs, calls } = makeProvisioner([app({ flags: 64 | 32768 }), app({ flags: 64 | 32768 | 524288 })]);
		expect(await notifs.ensureApplication({ intents: { messageContent: true } })).toEqual({
			updated: ["message content intent"],
		});
		expect(calls[1]).toMatchObject({ method: "PATCH", body: { flags: 64 | 32768 | 524288 } });
	});

	it("leaves the Message Content Intent alone when it is on, bit 19 or the plain bit 18", async () => {
		const limited = makeProvisioner([app({ flags: 524288 })]);
		expect(await limited.notifs.ensureApplication({ intents: { messageContent: true } })).toEqual({ updated: [] });
		const plain = makeProvisioner([app({ flags: 262144 })]);
		expect(await plain.notifs.ensureApplication({ intents: { messageContent: true } })).toEqual({ updated: [] });
		expect(limited.calls).toHaveLength(1);
	});

	it("switches the Message Content Intent off by clearing bit 19 only", async () => {
		const { notifs, calls } = makeProvisioner([app({ flags: 64 | 32768 | 524288 }), app({ flags: 64 | 32768 })]);
		expect((await notifs.ensureApplication({ intents: { messageContent: false } })).updated).toEqual([
			"message content intent",
		]);
		expect(calls[1]).toMatchObject({ body: { flags: 64 | 32768 } });
	});

	it("sets both intents in one request", async () => {
		const { notifs, calls } = makeProvisioner([app({ flags: 64 }), app({ flags: 64 | 32768 | 524288 })]);
		expect(await notifs.ensureApplication({ intents: { members: true, messageContent: true } })).toEqual({
			updated: ["intents", "message content intent"],
		});
		expect(calls.filter((c) => c.method === "PATCH")).toHaveLength(1);
		expect(calls[1]).toMatchObject({ body: { flags: 64 | 32768 | 524288 } });
	});

	it("changes one intent without disturbing the other when only one differs", async () => {
		const { notifs, calls } = makeProvisioner([app({ flags: 524288 }), app({ flags: 524288 | 32768 })]);
		expect(await notifs.ensureApplication({ intents: { members: true, messageContent: true } })).toEqual({
			updated: ["intents"],
		});
		expect(calls[1]).toMatchObject({ body: { flags: 524288 | 32768 } });
	});

	it("says so when Discord does not keep the Message Content Intent", async () => {
		const { notifs } = makeProvisioner([app({ flags: 0 }), app({ flags: 0 })]);
		await expect(notifs.ensureApplication({ intents: { messageContent: true } })).rejects.toThrow(
			/message content intent but Discord did not keep it/
		);
	});

	it("says so when Discord does not keep the intent", async () => {
		const { notifs } = makeProvisioner([app({ flags: 0 }), app({ flags: 0 })]);
		await expect(notifs.ensureApplication({ intents: { members: true } })).rejects.toThrow(/did not keep it/);
	});

	it("treats an answer with no flags at all as not having kept the intent", async () => {
		const { notifs } = makeProvisioner([app({ flags: 0 }), app({ flags: undefined })]);
		await expect(notifs.ensureApplication({ intents: { members: true } })).rejects.toThrow(/did not keep it/);
	});

	it("treats an answer with no flags at all as not having kept the Message Content Intent", async () => {
		const { notifs } = makeProvisioner([app({ flags: 0 }), app({ flags: undefined })]);
		await expect(notifs.ensureApplication({ intents: { messageContent: true } })).rejects.toThrow(
			/message content intent but Discord did not keep it/
		);
	});

	it("reports redirect URIs that are not registered as things to do by hand, and writes nothing for them", async () => {
		const { notifs, calls } = makeProvisioner([app({ redirect_uris: ["http://localhost:1/callback"] })]);
		const out = await notifs.ensureApplication({
			redirectUris: ["http://localhost:1/callback", "http://localhost:53682/callback"],
		});
		expect(out.updated).toEqual([]);
		expect(out.todo).toEqual([
			"add http://localhost:53682/callback under OAuth2 → Redirects in the Discord developer portal (the API does not allow setting it)",
		]);
		expect(calls).toHaveLength(1);
		const done = makeProvisioner([app()]);
		expect(
			await done.notifs.ensureApplication({ redirectUris: ["http://localhost:53682/callback"] })
		).toMatchObject({ updated: [], todo: expect.any(Array) });
	});

	it("returns the todo alongside what it updated", async () => {
		const { notifs } = makeProvisioner([app({ description: "old" }), app()]);
		const out = await notifs.ensureApplication({
			description: "Posts things",
			redirectUris: ["http://localhost:53682/callback"],
		});
		expect(out.updated).toEqual(["description"]);
		expect(out.todo).toHaveLength(1);
	});

	it("sends only what differs and says which", async () => {
		const { notifs, calls } = makeProvisioner([
			app({
				description: null,
				tags: [],
				install_params: undefined,
				terms_of_service_url: null,
				role_connections_verification_url: undefined,
			}),
			app(),
		]);
		expect(await notifs.ensureApplication(wanted)).toEqual({
			updated: ["description", "tags", "install", "termsUrl", "roleConnectionsUrl"],
		});
		expect(calls[1]).toMatchObject({
			method: "PATCH",
			url: `${BASE}/applications/@me`,
			body: {
				description: "Posts things",
				tags: ["GitHub", "automation"],
				install_params: { scopes: ["bot"], permissions: PERMS },
				terms_of_service_url: "https://x.test/terms",
				role_connections_verification_url: "https://x.test/roles",
			},
		});
		expect(calls[1]?.body).not.toHaveProperty("privacy_policy_url");
	});

	it("changes the install link when its scopes or its permissions differ", async () => {
		const scopes = makeProvisioner([
			app({ install_params: { scopes: ["bot", "applications.commands"], permissions: PERMS } }),
			app(),
		]);
		expect((await scopes.notifs.ensureApplication(wanted)).updated).toEqual(["install"]);
		const perms = makeProvisioner([app({ install_params: { scopes: ["bot"], permissions: "8" } }), app()]);
		expect((await perms.notifs.ensureApplication(wanted)).updated).toEqual(["install"]);
	});

	it("explains a private application that cannot have an install link, and passes other errors on", async () => {
		const refused = makeProvisioner([
			app({ install_params: undefined }),
			{
				status: 400,
				body: {
					message: "Invalid Form Body",
					code: 50035,
					errors: { _errors: [{ code: "APPLICATION_INSTALL_NEEDS_PUBLIC_INTEGRATION" }] },
				},
			},
		]);
		await expect(refused.notifs.ensureApplication(wanted)).rejects.toThrow(
			/only allows an install link on a public application, and this one is private.*Remove `install`/
		);
		const other = makeProvisioner([app({ install_params: undefined }), { status: 500, body: {} }]);
		const err = await other.notifs.ensureApplication(wanted).catch((e: unknown) => e);
		expect(err).toBeInstanceOf(ProviderApiError);
		expect((err as ProviderApiError).status).toBe(500);
	});

	it("tells tags apart by their items, and compares scopes by their exact case", async () => {
		const tags = makeProvisioner([app({ tags: ["a", "b"] }), app({ tags: ["a,b"] })]);
		expect((await tags.notifs.ensureApplication({ tags: ["a,b"] })).updated).toEqual(["tags"]);
		const scopes = makeProvisioner([app({ install_params: { scopes: ["BOT"], permissions: PERMS } }), app()]);
		expect((await scopes.notifs.ensureApplication({ install: wanted.install })).updated).toEqual(["install"]);
	});

	it("leaves out what the layout does not state", async () => {
		const { notifs, calls } = makeProvisioner([app()]);
		expect(await notifs.ensureApplication({ tags: ["automation", "github"] })).toEqual({ updated: [] });
		expect(calls).toHaveLength(1);
	});

	it("fails, naming each field, when Discord does not keep what was sent", async () => {
		const bare = {
			description: "old",
			tags: [],
			install_params: undefined,
			terms_of_service_url: null,
			privacy_policy_url: null,
			role_connections_verification_url: null,
		};
		const { notifs } = makeProvisioner([app(bare), app(bare)]);
		await expect(notifs.ensureApplication(wanted)).rejects.toThrow(
			/sent description, tags, install, termsUrl, privacyUrl, roleConnectionsUrl but Discord did not keep them -- it may not accept that field/
		);
		const one = makeProvisioner([app({ terms_of_service_url: null }), app({ terms_of_service_url: null })]);
		await expect(one.notifs.ensureApplication(wanted)).rejects.toThrow(/sent termsUrl but Discord did not keep it/);
	});

	it("fails when the install link comes back with other scopes or permissions", async () => {
		const wrongScopes = { install_params: { scopes: ["applications.commands"], permissions: PERMS } };
		const a = makeProvisioner([app({ install_params: undefined }), app(wrongScopes)]);
		await expect(a.notifs.ensureApplication(wanted)).rejects.toThrow(/sent install but/);
		const wrongPerms = { install_params: { scopes: ["bot"], permissions: "8" } };
		const b = makeProvisioner([app({ install_params: undefined }), app(wrongPerms)]);
		await expect(b.notifs.ensureApplication(wanted)).rejects.toThrow(/sent install but/);
	});

	it("treats a description or tags that Discord leaves out as empty", async () => {
		const { notifs } = makeProvisioner([
			app({ description: undefined, tags: undefined }),
			app({ description: undefined, tags: undefined }),
		]);
		await expect(notifs.ensureApplication({ description: "x", tags: ["a"] })).rejects.toThrow(
			/sent description, tags but/
		);
	});
});

describe("DiscordNotifications — reading the application and @everyone back", () => {
	it("reads the application in the layout's terms", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [] },
			{
				body: {
					id: "9",
					name: "holonet",
					description: "Posts things",
					tags: ["a"],
					install_params: { scopes: ["bot"], permissions: permissions(["ViewChannel"]) },
					terms_of_service_url: "https://x.test/terms",
					privacy_policy_url: "https://x.test/privacy",
					role_connections_verification_url: "https://x.test/roles",
				},
			},
		]);
		const found = await notifs.inspect({ application: { tags: ["a"] } });
		expect(calls).toContainEqual(expect.objectContaining({ method: "GET", url: `${BASE}/applications/@me` }));
		expect(found.application).toEqual({
			description: "Posts things",
			tags: ["a"],
			install: { scopes: ["bot"], permissions: ["ViewChannel"] },
			termsUrl: "https://x.test/terms",
			privacyUrl: "https://x.test/privacy",
			roleConnectionsUrl: "https://x.test/roles",
			intents: { members: false, messageContent: false },
			redirectUris: [],
		});
	});

	it("leaves out what the application does not have", async () => {
		const { notifs } = makeProvisioner([{ body: [] }, { body: { id: "9", name: "holonet" } }]);
		const found = await notifs.inspect({ application: { tags: ["a"] } });
		expect(found.application).toEqual({
			tags: [],
			intents: { members: false, messageContent: false },
			redirectUris: [],
		});
	});

	it("reports a failed read of the application on its own", async () => {
		const { notifs } = makeProvisioner([{ body: [] }, { status: 500, body: {} }]);
		const found = await notifs.inspect({ application: { tags: ["a"] } });
		expect(found.application).toBeUndefined();
		expect(found.applicationError).toMatch(/500/);
	});

	it("reads what everyone may do, and says when it cannot", async () => {
		const ok = makeProvisioner([
			{ body: [] },
			{
				body: [
					{
						id: GUILD,
						name: "@everyone",
						color: 0,
						mentionable: false,
						permissions: permissions(["ViewChannel"]),
					},
				],
			},
		]);
		expect((await ok.notifs.inspect({ everyone: { deny: ["MentionEveryone"] } })).everyone).toEqual({
			permissions: ["ViewChannel"],
		});
		expect(ok.calls).toContainEqual(
			expect.objectContaining({ method: "GET", url: `${BASE}/guilds/${GUILD}/roles` })
		);
		const missing = makeProvisioner([{ body: [] }, { body: [] }]);
		expect((await missing.notifs.inspect({ everyone: { deny: ["MentionEveryone"] } })).everyoneError).toMatch(
			/no @everyone role/
		);
		const failed = makeProvisioner([{ body: [] }, { status: 500, body: {} }]);
		expect((await failed.notifs.inspect({ everyone: { deny: ["MentionEveryone"] } })).everyoneError).toMatch(/500/);
	});
});

describe("DiscordNotifications.validateLayout — application and everyone", () => {
	const { notifs } = makeProvisioner([]);
	const check = (layout: Record<string, unknown>) => notifs.validateLayout(layout as never);

	it("accepts a layout within Discord's limits", () => {
		expect(
			check({
				application: {
					description: "x".repeat(400),
					tags: ["a", "b", "c", "d", "e"],
					termsUrl: "https://x.test",
					install: { scopes: ["bot"], permissions: ["ViewChannel"] },
				},
				everyone: { allow: ["ViewChannel"], deny: ["MentionEveryone"] },
			})
		).toBeUndefined();
	});

	it("accepts an application with no install link, and an everyone that only allows or only denies", () => {
		expect(check({ application: { tags: ["a"] } })).toBeUndefined();
		expect(check({ everyone: { allow: ["ViewChannel"] } })).toBeUndefined();
		expect(check({ everyone: { deny: ["MentionEveryone"] } })).toBeUndefined();
	});

	it("names a description, tag list or tag that is too long", () => {
		expect(check({ application: { description: "x".repeat(401) } })).toMatch(
			/401 characters; Discord allows up to 400/
		);
		expect(check({ application: { tags: ["a", "b", "c", "d", "e", "f"] } })).toMatch(
			/6 tags; Discord allows up to 5/
		);
		expect(check({ application: { tags: ["x".repeat(21)] } })).toMatch(/over 20 characters/);
	});

	it("refuses a scope Discord does not offer, including one in the wrong case", () => {
		const install = (scopes: string[]) => ({ application: { install: { scopes, permissions: [] } } });
		expect(check(install(["botz"]))).toMatch(/"botz", which is not an OAuth2 scope Discord offers/);
		expect(check(install(["BOT"]))).toMatch(/"BOT"/);
		expect(check(install(["bot", "applications.commands"]))).toBeUndefined();
	});

	it("wants https links, a scope for the install link, and real permission names", () => {
		expect(check({ application: { privacyUrl: "http://x.test" } })).toMatch(
			/`privacyUrl` "http:\/\/x.test" must start with https/
		);
		expect(check({ application: { install: { scopes: [], permissions: [] } } })).toMatch(
			/`install.scopes` is empty/
		);
		expect(check({ application: { install: { scopes: ["bot"], permissions: ["Nope"] } } })).toMatch(
			/install.permissions/
		);
		expect(check({ everyone: { deny: ["Nope"] } })).toMatch(/^everyone: /);
	});
});

describe("role members", () => {
	const roles = [{ id: "91", name: "Gatekeepers", color: 0, mentionable: true }];

	it("roleMembers lists who holds the role, by id and username", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: roles },
			{
				body: [
					{ user: { id: "333", username: "luke" }, roles: ["91"] },
					{ user: { id: "444" }, roles: ["91"] },
					{ roles: ["91"] },
				],
			},
		]);
		expect(await notifs.roleMembers("gatekeepers")).toEqual([{ id: "333", name: "luke" }, { id: "444" }]);
		expect(calls[1]?.url).toContain(`/guilds/${GUILD}/members?limit=1000`);
	});

	it("explains the Server Members Intent when Discord answers 403", async () => {
		const { notifs } = makeProvisioner([{ body: roles }, { status: 403, body: { code: 50001 } }]);
		await expect(notifs.roleMembers("gatekeepers")).rejects.toThrow(/Server Members Intent/);
	});

	it("passes any other listing failure through", async () => {
		const { notifs } = makeProvisioner([{ body: roles }, { status: 500, body: {} }]);
		await expect(notifs.roleMembers("gatekeepers")).rejects.toMatchObject({ status: 500 });
	});

	it("addRoleMember and removeRoleMember use the role's id", async () => {
		const { notifs, calls } = makeProvisioner([{ body: roles }, { status: 204 }, { body: roles }, { status: 204 }]);
		await notifs.addRoleMember("gatekeepers", "333");
		await notifs.removeRoleMember("gatekeepers", "333");
		expect(calls[1]).toMatchObject({ method: "PUT", url: `${BASE}/guilds/${GUILD}/members/333/roles/91` });
		expect(calls[3]).toMatchObject({ method: "DELETE", url: `${BASE}/guilds/${GUILD}/members/333/roles/91` });
	});

	it("a role that is missing, or named twice, is an error that says what to do", async () => {
		const missing = makeProvisioner([{ body: [] }]);
		await expect(missing.notifs.roleMembers("gatekeepers")).rejects.toThrow(/no role named .*setup notifications/);
		const twice = makeProvisioner([
			{ body: [...roles, { id: "92", name: "gatekeepers", color: 0, mentionable: false }] },
		]);
		await expect(twice.notifs.roleMembers("gatekeepers")).rejects.toThrow(/2 roles are named/);
	});
});

describe("application intents and redirect URIs in inspect and validateLayout", () => {
	it("inspect reports the intent and the registered redirect URIs", async () => {
		const { notifs } = makeProvisioner([
			{ body: [] },
			{ body: { id: "9", name: "h", flags: 32768, redirect_uris: ["http://localhost:53682/callback"] } },
		]);
		const found = await notifs.inspect({ application: { intents: { members: true } } });
		expect(found.application).toMatchObject({
			intents: { members: true },
			redirectUris: ["http://localhost:53682/callback"],
		});
	});

	it("inspect reports the Message Content Intent from bit 19 or the plain bit", async () => {
		for (const [flags, on] of [
			[524288, true],
			[262144, true],
			[32768, false],
		] as const) {
			const { notifs } = makeProvisioner([{ body: [] }, { body: { id: "9", name: "h", flags } }]);
			const found = await notifs.inspect({ application: { intents: { messageContent: true } } });
			expect(found.application?.intents?.messageContent).toBe(on);
		}
	});

	it("validateLayout refuses an intent that is not true or false", () => {
		const { notifs } = makeProvisioner([]);
		expect(notifs.validateLayout({ application: { intents: { messageContent: "yes" as never } } })).toMatch(
			/intents.messageContent` must be true or false/
		);
		expect(
			notifs.validateLayout({ application: { intents: { members: true, messageContent: false } } })
		).toBeUndefined();
	});

	it("inspect reports the intent off and no redirects when the application has none", async () => {
		const { notifs } = makeProvisioner([{ body: [] }, { body: { id: "9", name: "h" } }]);
		const found = await notifs.inspect({ application: { intents: { members: true } } });
		expect(found.application).toMatchObject({ intents: { members: false }, redirectUris: [] });
	});

	it("validateLayout refuses a redirect URI that is neither https nor local", () => {
		const { notifs } = makeProvisioner([]);
		expect(notifs.validateLayout({ application: { redirectUris: ["http://example.com/cb"] } })).toMatch(
			/redirectUris/
		);
		expect(
			notifs.validateLayout({
				application: { redirectUris: ["https://a.example/cb", "http://localhost:53682/callback"] },
			})
		).toBeUndefined();
	});
});

describe("DiscordNotifications postMessage", () => {
	const chans = { body: [text("2001", "alerts")] };

	it("posts as the bot in the named channel, mentioning no one and drawing no link cards, and cuts a long message at 2000 characters", async () => {
		const { notifs, calls } = makeProvisioner([chans, { body: { id: "9", channel_id: "2001", content: "x" } }]);
		await notifs.postMessage("alerts", "x".repeat(2500));
		expect(calls[1]).toMatchObject({
			method: "POST",
			url: `${BASE}/channels/2001/messages`,
			body: { content: "x".repeat(2000), flags: 4, allowed_mentions: { parse: [] } },
		});
	});

	it("links each #channel of the server in the message and leaves an unknown one as written", async () => {
		const { notifs, calls } = makeProvisioner([
			{ body: [text("2001", "alerts"), text("2002", "rules")] },
			{ body: { id: "9", channel_id: "2001", content: "x" } },
		]);
		await notifs.postMessage("alerts", "- #rules: differs, see #nowhere");
		expect(calls[1]).toMatchObject({ body: { content: "- <#2002>: differs, see #nowhere" } });
	});

	it("says so when the channel is not there", async () => {
		const { notifs } = makeProvisioner([chans]);
		await expect(notifs.postMessage("nope", "hi")).rejects.toThrow(/a posted message name the channel `nope`/);
	});
});

describe("DiscordNotifications pinned messages", () => {
	const chans = { body: [text("2001", "welcome"), text("2002", "rules")] };
	const me = { body: { id: BOT, username: "holonet" } };
	const mine = (id: string, content: string, pinned = true) => ({ id, content, pinned, author: { id: BOT } });
	const posted = { body: { id: "5002", channel_id: "2001", content: "Hello" } };
	const pins = [{ channel: "welcome", content: "Hello" }];
	const writes = (calls: Array<{ method: string; url: string }>) => calls.filter((c) => c.method !== "GET");

	it("posts a message that is not there yet without letting it mention anyone, and pins it", async () => {
		const { notifs, calls } = makeProvisioner([
			chans,
			me,
			{ body: [] },
			posted,
			{ status: 204 },
			{ body: [mine("5002", "Hello")] },
		]);
		expect(await notifs.ensurePinned(pins)).toEqual({ updated: ["#welcome"] });
		expect(calls[3]).toMatchObject({
			method: "POST",
			url: `${BASE}/channels/2001/messages`,
			body: { content: "Hello", allowed_mentions: { parse: [] } },
		});
		expect(calls[4]).toMatchObject({ method: "PUT", url: `${BASE}/channels/2001/pins/5002` });
	});

	it("leaves messages that say exactly this alone, ignoring other people's, and keeps every message a channel declares", async () => {
		const { notifs, calls } = makeProvisioner([
			chans,
			me,
			{
				body: [
					{ id: "5100", content: "Hello", pinned: true, author: { id: "someone" } },
					mine("5001", "Hello"),
					mine("5003", "Second"),
				],
			},
		]);
		expect(
			await notifs.ensurePinned([
				{ channel: "welcome", content: "Hello" },
				{ channel: "welcome", content: "Second" },
			])
		).toEqual({ updated: [] });
		expect(writes(calls)).toHaveLength(0);
	});

	it("replaces a pinned message that says something else, only once the new one is pinned", async () => {
		const { notifs, calls } = makeProvisioner([
			chans,
			me,
			{ body: [mine("5000", "Old words")] },
			posted,
			{ status: 204 },
			{ status: 204 },
			{ body: [mine("5002", "Hello")] },
		]);
		expect(await notifs.ensurePinned(pins)).toEqual({ updated: ["#welcome"] });
		expect(calls.map((c) => c.method)).toEqual(["GET", "GET", "GET", "POST", "PUT", "DELETE", "GET"]);
		expect(calls[5]).toMatchObject({ url: `${BASE}/channels/2001/messages/5000` });
	});

	it("removes a pin the layout does not declare, and a second copy of one it does, even when the declared one is in place", async () => {
		const { notifs, calls } = makeProvisioner([
			chans,
			me,
			{ body: [mine("5009", "Hello"), mine("5001", "Hello"), mine("5000", "Stray")] },
			{ status: 204 },
			{ status: 204 },
		]);
		expect(await notifs.ensurePinned(pins)).toEqual({ updated: ["#welcome"] });
		expect(writes(calls).map((c) => c.url)).toEqual([
			`${BASE}/channels/2001/messages/5000`,
			`${BASE}/channels/2001/messages/5009`,
		]);
	});

	it("pins a copy a lost answer left unpinned, and makes room when the channel is at Discord's pin limit", async () => {
		const orphan = makeProvisioner([
			chans,
			me,
			{ body: [mine("5003", "Hello", false)] },
			{ status: 204 },
			{ body: [mine("5003", "Hello")] },
		]);
		expect(await orphan.notifs.ensurePinned(pins)).toEqual({ updated: ["#welcome"] });
		expect(writes(orphan.calls).map((c) => c.method)).toEqual(["PUT"]);

		const full = makeProvisioner([
			chans,
			me,
			{ body: [mine("5000", "Old")] },
			posted,
			{ status: 400, body: { message: "Maximum number of pins reached (50)", code: 30003 } },
			{ status: 204 },
			{ status: 204 },
			{ body: [mine("5002", "Hello")] },
		]);
		expect(await full.notifs.ensurePinned(pins)).toEqual({ updated: ["#welcome"] });
		expect(full.calls.map((c) => c.method)).toEqual(["GET", "GET", "GET", "POST", "PUT", "DELETE", "PUT", "GET"]);
	});

	it("keeps the oldest when two runs at once pinned the same message", async () => {
		const { notifs, calls } = makeProvisioner([
			chans,
			me,
			{ body: [] },
			posted,
			{ status: 204 },
			{ body: [mine("5005", "Hello"), mine("5002", "Hello")] },
			{ status: 204 },
		]);
		await notifs.ensurePinned(pins);
		expect(calls.at(-1)).toMatchObject({ method: "DELETE", url: `${BASE}/channels/2001/messages/5005` });
	});

	it("takes its new copy back and says which permission is missing when pinning is refused", async () => {
		const { notifs, calls } = makeProvisioner([
			chans,
			me,
			{ body: [] },
			posted,
			{ status: 403, body: { message: "Missing Permissions", code: 50013 } },
			{ status: 204 },
		]);
		const err = (await notifs.ensurePinned(pins).catch((e: Error) => e)) as ElevationRequiredError;
		expect(err).toBeInstanceOf(ElevationRequiredError);
		expect(err.elevation).toMatchObject({ permission: "PinMessages", label: "Pin Messages", keep: true });
		expect(err.message).toMatch(/could not pin the message in #welcome: its role lacks Pin Messages/);
		const bits = BigInt(
			new URL(err.message.match(/https:\/\/discord\.com\/oauth2\/authorize\S+/)![0]).searchParams.get(
				"permissions"
			)!
		);
		expect(bits & (1n << 51n)).toBe(1n << 51n);
		// Manage Messages no longer covers pinning, so it is not asked for.
		expect(bits & (1n << 13n)).toBe(0n);
		expect(calls[5]).toMatchObject({ method: "DELETE", url: `${BASE}/channels/2001/messages/5002` });
	});

	describe("channel links", () => {
		const said = "See #rules, #welcome and #nope, https://x.dev/#rules, a#rules (#rules)\n#dev";
		const linked = "See <#2002>, <#2001> and #nope, https://x.dev/#rules, a#rules (<#2002>)\n#dev";
		const list = {
			body: [text("2001", "welcome"), text("2002", "rules"), text("2003", "dev"), text("2004", "dev")],
		};

		it("turns the channel names it can place into links, and leaves the rest as written", async () => {
			const { notifs, calls } = makeProvisioner([
				list,
				me,
				{ body: [] },
				{ body: { id: "5002", channel_id: "2001", content: linked } },
				{ status: 204 },
				{ body: [mine("5002", linked)] },
			]);
			await notifs.ensurePinned([{ channel: "welcome", content: said }]);
			expect(calls[3]).toMatchObject({ body: { content: linked } });
		});

		it("links names with non-ASCII letters, after quotes and markdown, and never inside a URL", async () => {
			const said2 = '"#rules" **#café** (#rules) https://x.dev/a(#rules) <https://x.dev/#welcome>';
			const linked2 = '"<#2002>" **<#2005>** (<#2002>) https://x.dev/a(#rules) <https://x.dev/#welcome>';
			const { notifs, calls } = makeProvisioner([
				{ body: [text("2001", "welcome"), text("2002", "rules"), text("2005", "café")] },
				me,
				{ body: [] },
				{ body: { id: "5002", channel_id: "2001", content: linked2 } },
				{ status: 204 },
				{ body: [mine("5002", linked2)] },
			]);
			await notifs.ensurePinned([{ channel: "welcome", content: said2 }]);
			expect(calls[3]).toMatchObject({ body: { content: linked2 } });
		});

		it("refuses, before posting anything, a message that the links make longer than Discord allows", async () => {
			const long = "#rules ".repeat(280); // 1960 as written, 2240 once linked
			const { notifs, calls } = makeProvisioner([list]);
			await expect(notifs.ensurePinned([{ channel: "welcome", content: long }])).rejects.toThrow(
				/is 2\d{3} characters once its channel names are linked; Discord allows up to 2000/
			);
			expect(writes(calls)).toEqual([]);
		});

		it("counts a pin that already shows the links as in place", async () => {
			const { notifs, calls } = makeProvisioner([list, me, { body: [mine("5002", linked)] }]);
			expect(await notifs.ensurePinned([{ channel: "welcome", content: said }])).toEqual({ updated: [] });
			expect(writes(calls)).toEqual([]);
		});
	});

	describe("when the role holds Pin Messages but the refusal stays", () => {
		const PIN = (1n << 51n).toString();
		const refused = { status: 403, body: { message: "Missing Permissions", code: 50013 } };
		const server = [
			{ body: { id: GUILD, name: "The Holocron", owner_id: "someone" } },
			{ body: { user: { id: BOT }, roles: ["r1"] } },
			{
				body: [
					{ id: GUILD, name: "@everyone", color: 0, mentionable: false, permissions: "1024" },
					{ id: "r1", name: "Holonet", color: 0, mentionable: false, permissions: PIN },
				],
			},
		];
		const welcomeWith = (overwrites: Array<{ id: string; type: 0 | 1; allow: string; deny: string }>) => ({
			body: [{ ...text("2001", "welcome"), permission_overwrites: overwrites }, text("2002", "rules")],
		});
		const run = (overwrites: Array<{ id: string; type: 0 | 1; allow: string; deny: string }>) =>
			makeProvisioner(
				[chans, me, { body: [] }, posted, refused, { status: 204 }, ...server, welcomeWith(overwrites)],
				{
					guildId: GUILD,
				}
			)
				.notifs.ensurePinned(pins)
				.catch((e: Error) => e);

		it("points at the channel's override instead of offering a link that cannot help", async () => {
			const err = (await run([{ id: GUILD, type: 0, allow: "0", deny: PIN }])) as Error;
			expect(err).not.toBeInstanceOf(ElevationRequiredError);
			expect(err.message).toMatch(/its role has Pin Messages, but the channel's permissions take it away/);
		});

		it("applies the overrides in Discord's order: a role's allow beats @everyone's deny, and a member's beats both", async () => {
			const byRole = await run([
				{ id: GUILD, type: 0, allow: "0", deny: PIN },
				{ id: "r1", type: 0, allow: PIN, deny: "0" },
			]);
			expect(byRole).toBeInstanceOf(ElevationRequiredError);
			const byMember = await run([
				{ id: "r1", type: 0, allow: "0", deny: PIN },
				{ id: BOT, type: 1, allow: PIN, deny: "0" },
			]);
			expect(byMember).toBeInstanceOf(ElevationRequiredError);
			const otherMember = await run([{ id: "9999", type: 1, allow: "0", deny: PIN }]);
			expect(otherMember).toBeInstanceOf(ElevationRequiredError);
		});
	});

	describe("when the channel's overrides do not matter", () => {
		const refused = { status: 403, body: { message: "Missing Permissions", code: 50013 } };
		const start = [chans, me, { body: [] }, posted, refused, { status: 204 }];
		const roleWith = (permissions: string) => [
			{ body: { id: GUILD, name: "The Holocron", owner_id: "someone" } },
			{ body: { user: { id: BOT }, roles: ["r1"] } },
			{
				body: [
					{ id: GUILD, name: "@everyone", color: 0, mentionable: false, permissions: "0" },
					{ id: "r1", name: "Holonet", color: 0, mentionable: false, permissions },
				],
			},
		];
		const fail = (rest: Array<Record<string, unknown>>) =>
			makeProvisioner([...start, ...rest], { guildId: GUILD })
				.notifs.ensurePinned(pins)
				.catch((e: Error) => e);

		it("still offers the link when the role lacks Pin Messages, and when the owner's own check cannot be made", async () => {
			expect(await fail(roleWith("1024"))).toBeInstanceOf(ElevationRequiredError);
			expect(await fail([])).toBeInstanceOf(ElevationRequiredError);
		});

		it("never blames an override for an Administrator or the owner", async () => {
			expect(await fail(roleWith("8"))).toBeInstanceOf(ElevationRequiredError);
			expect(await fail([{ body: { id: GUILD, name: "The Holocron", owner_id: BOT } }])).toBeInstanceOf(
				ElevationRequiredError
			);
		});
	});

	it("passes any other pinning failure on as it is, even when the cleanup fails too, and leaves an orphan it did not post", async () => {
		const failing = makeProvisioner([
			chans,
			me,
			{ body: [] },
			posted,
			{ status: 500, body: { message: "boom" } },
			{ status: 500, body: { message: "boom" } },
		]);
		await expect(failing.notifs.ensurePinned(pins)).rejects.toBeInstanceOf(ProviderApiError);
		const orphan = makeProvisioner([
			chans,
			me,
			{ body: [mine("5003", "Hello", false)] },
			{ status: 500, body: { message: "boom" } },
		]);
		await expect(orphan.notifs.ensurePinned(pins)).rejects.toBeInstanceOf(ProviderApiError);
		expect(writes(orphan.calls).map((c) => c.method)).toEqual(["PUT"]);
		const limit = makeProvisioner([
			chans,
			me,
			{ body: [] },
			posted,
			{ status: 400, body: { message: "full", code: 30003 } },
			{ status: 204 },
		]);
		await expect(limit.notifs.ensurePinned(pins)).rejects.toBeInstanceOf(ProviderApiError);
	});

	it("names a channel the server does not have", async () => {
		const { notifs } = makeProvisioner([chans]);
		await expect(notifs.ensurePinned([{ channel: "nope", content: "x" }])).rejects.toThrow(
			/pinned messages name the channel `nope`/
		);
	});

	it("reports in inspect whether each is in place, missing or different, counting a stray pin as different", async () => {
		const { notifs } = makeProvisioner([
			chans,
			me,
			{ body: [mine("5001", "Hello"), mine("5004", "Stray")] },
			{ body: [] },
		]);
		const found = await notifs.inspect({
			categories: [],
			pinned: [
				{ channel: "welcome", content: "Hello" },
				{ channel: "rules", content: "Hello" },
				{ channel: "welcome", content: "More" },
			],
		});
		expect(found.pinned).toEqual([
			{ channel: "welcome", state: "different" },
			{ channel: "rules", state: "missing" },
			{ channel: "welcome", state: "different" },
		]);
	});

	it("says why the pinned messages could not be read", async () => {
		const { notifs } = makeProvisioner([chans, me, { status: 500, body: { message: "boom" } }]);
		const found = await notifs.inspect({ categories: [], pinned: pins });
		expect(found.pinnedError).toBeTruthy();
		expect(found.pinned).toBeUndefined();
	});

	it("refuses a message longer than Discord allows", () => {
		const { notifs } = makeProvisioner([]);
		expect(notifs.validateLayout({ pinned: [{ channel: "welcome", content: "x".repeat(2001) }] })).toMatch(
			/2001 characters; Discord allows up to 2000/
		);
		expect(notifs.validateLayout({ pinned: pins })).toBeUndefined();
	});

	it("names the file a too-long message came from", () => {
		const { notifs } = makeProvisioner([]);
		expect(
			notifs.validateLayout({ pinned: [{ channel: "rules", file: "RULES.md", content: "x".repeat(2001) }] })
		).toMatch(/message for `rules` \(from `RULES.md`\) is 2001 characters; Discord allows up to 2000/);
	});

	it("leaves a message with no text yet to the step that reads its file", () => {
		const { notifs } = makeProvisioner([]);
		expect(notifs.validateLayout({ pinned: [{ channel: "rules", file: "RULES.md" }] })).toBeUndefined();
	});

	it("refuses to post a message whose file was never read into its text", async () => {
		const { notifs } = makeProvisioner([chans, me]);
		await expect(notifs.ensurePinned([{ channel: "welcome", file: "RULES.md" }])).rejects.toThrow(
			/pinned message for #welcome has no text: its `file` was not read/
		);
	});

	it("reports a message whose file was never read as unreadable, not as missing", async () => {
		const { notifs } = makeProvisioner([chans, me]);
		const found = await notifs.inspect({ categories: [], pinned: [{ channel: "welcome", file: "RULES.md" }] });
		expect(found.pinnedError).toMatch(/has no text/);
		expect(found.pinned).toBeUndefined();
	});
});

describe("DiscordNotifications elevation", () => {
	const me = { body: { id: BOT, username: "holonet" } };
	const guildBody = (owner: string) => ({ body: { id: GUILD, name: "The Holocron", owner_id: owner } });
	const roles = {
		body: [
			{ id: GUILD, name: "@everyone", color: 0, mentionable: false, permissions: "1024" },
			{ id: "r1", name: "Holonet", color: 0, mentionable: false, permissions: "8" },
			{ id: "r2", name: "other", color: 0, mentionable: false, permissions: "2048" },
		],
	};
	const member = (rolesHeld: string[]) => ({ body: { user: { id: BOT }, roles: rolesHeld } });

	it("carries both links on the error, so setup can walk a person through it", async () => {
		const { notifs } = makeProvisioner([
			{ body: { id: GUILD, name: "x", verification_level: 0, features: ["NEWS"] } },
			{ body: [text("2001", "rules")] },
			{ body: { id: GUILD, name: "x", verification_level: 0, features: ["NEWS"] } },
			{ status: 403, body: { message: "Missing Permissions", code: 50013 } },
			me,
		]);
		const err = (await notifs.ensureServer({ community: true }).catch((e: unknown) => e)) as ElevationRequiredError;
		expect(err).toBeInstanceOf(ElevationRequiredError);
		expect(err.elevation.permission).toBe("Administrator");
		expect(new URL(err.elevation.grantUrl!).searchParams.get("permissions")).toBe("8");
		expect(BigInt(new URL(err.elevation.revokeUrl!).searchParams.get("permissions")!) & 8n).toBe(0n);
	});

	it("keeps Pin Messages in the link that takes Administrator away when the layout pins messages, and says what was applied", async () => {
		const { notifs } = makeProvisioner(
			[
				{ body: { id: GUILD, name: "x", verification_level: 0, features: ["NEWS"] } },
				{ body: [text("2001", "rules")] },
				{ body: { id: GUILD, name: "x", verification_level: 0, features: ["NEWS"] } },
				{ status: 403, body: { message: "Missing Permissions", code: 50013 } },
				me,
			],
			{ guildId: GUILD, layout: { pinned: [{ channel: "rules", content: "x" }] } }
		);
		const err = (await notifs.ensureServer({ community: true }).catch((e: unknown) => e)) as ElevationRequiredError;
		const bits = BigInt(new URL(err.elevation.revokeUrl!).searchParams.get("permissions")!);
		expect(bits & (1n << 51n)).toBe(1n << 51n);
		// Manage Messages no longer covers pinning, so it is not asked for.
		expect(bits & (1n << 13n)).toBe(0n);
		expect(bits & 8n).toBe(0n);
	});

	it("says the bot holds Administrator when its role has it, and when it owns the server", async () => {
		const held = makeProvisioner([me, guildBody("someone"), member(["r1"]), roles]);
		expect(await held.notifs.holdsPermission("Administrator")).toBe(true);
		const owner = makeProvisioner([me, guildBody(BOT)]);
		expect(await owner.notifs.holdsPermission("Administrator")).toBe(true);
	});

	it("says it does not once the role is gone, but still sees a named permission it has", async () => {
		const none = makeProvisioner([me, guildBody("someone"), member(["r2"]), roles]);
		expect(await none.notifs.holdsPermission("Administrator")).toBe(false);
		const named = makeProvisioner([me, guildBody("someone"), member(["r2"]), roles]);
		expect(await named.notifs.holdsPermission("SendMessages")).toBe(true);
	});
});

describe("DiscordNotifications.inspect — the bot's threads in a pull request feed forum", () => {
	const PRS = {
		categories: [{ name: "BUILD", channels: [{ name: "prs", kind: "forum" as const, feeds: { prs: true } }] }],
	};
	const THREADS = ["ViewChannel", "CreatePublicThreads", "SendMessagesInThreads", "ManageThreads"] as const;
	const me = { body: { id: BOT, username: "holonet" } };
	const guild = (owner: string) => ({ body: { id: GUILD, name: "The Holocron", owner_id: owner } });
	const held = { body: { user: { id: BOT }, roles: ["r1"] } };
	const rolesWith = (names: readonly (typeof THREADS)[number][] | readonly ["Administrator"]) => ({
		body: [
			{ id: GUILD, name: "@everyone", color: 0, mentionable: false, permissions: "0" },
			{ id: "r1", name: "Holonet", color: 0, mentionable: false, permissions: permissions([...names]) },
		],
	});
	const forum = (overwrites: unknown[] = [], name = "prs") => ({
		body: [
			category("1001", "BUILD"),
			{ id: "2003", name, type: ChannelType.Forum, parent_id: "1001", permission_overwrites: overwrites },
		],
	});
	const inspect = async (responses: Parameters<typeof makeProvisioner>[0]) =>
		(await makeProvisioner(responses).notifs.inspect(PRS)).channels.find((c) => c.name === "prs");

	it("says the bot can post and manage when its role holds the permissions", async () => {
		const found = await inspect([forum(), me, guild("someone"), held, rolesWith(THREADS)]);
		expect(found?.botThreads).toEqual({ post: true, manage: true });
		expect(found).not.toHaveProperty("botThreadsError");
	});

	it("says each one is missing when the role lacks it", async () => {
		const noManage = await inspect([forum(), me, guild("someone"), held, rolesWith(THREADS.slice(0, 3))]);
		expect(noManage?.botThreads).toEqual({ post: true, manage: false });
		const noPost = await inspect([forum(), me, guild("someone"), held, rolesWith(["ManageThreads"])]);
		expect(noPost?.botThreads).toEqual({ post: false, manage: true });
	});

	it("applies the forum's own overwrites, which can take a permission away or give it back", async () => {
		const denied = await inspect([
			forum([{ id: GUILD, type: 0, allow: "0", deny: permissions(["ManageThreads"]) }]),
			me,
			guild("someone"),
			held,
			rolesWith(THREADS),
		]);
		expect(denied?.botThreads).toEqual({ post: true, manage: false });
		const given = await inspect([
			forum([{ id: BOT, type: 1, allow: permissions(["ManageThreads"]), deny: "0" }]),
			me,
			guild("someone"),
			held,
			rolesWith(THREADS.slice(0, 3)),
		]);
		expect(given?.botThreads).toEqual({ post: true, manage: true });
	});

	it("takes the server's owner as able to do both", async () => {
		const found = await inspect([forum(), me, guild(BOT)]);
		expect(found?.botThreads).toEqual({ post: true, manage: true });
	});

	it("takes Administrator as able to do both, whatever the forum's overwrites say", async () => {
		const found = await inspect([
			forum([{ id: GUILD, type: 0, allow: "0", deny: permissions(["ManageThreads"]) }]),
			me,
			guild("someone"),
			held,
			rolesWith(["Administrator"]),
		]);
		expect(found?.botThreads).toEqual({ post: true, manage: true });
	});

	it("reports why it could not tell, and keeps the rest of what it read", async () => {
		const found = await inspect([forum(), { status: 403, body: { message: "Missing Access", code: 50001 } }]);
		expect(found?.botThreadsError).toBeTruthy();
		expect(found).not.toHaveProperty("botThreads");
		expect(found?.kind).toBe("forum");
	});

	it("reads nothing for a forum without the feed, or a text channel of that name", async () => {
		const plain = await makeProvisioner([forum([], "ideas")]).notifs.inspect({
			categories: [{ name: "BUILD", channels: [{ name: "ideas", kind: "forum" }] }],
		});
		expect(plain.channels.find((c) => c.name === "ideas")).not.toHaveProperty("botThreads");
		const asText = await makeProvisioner([{ body: [text("2001", "prs")] }]).notifs.inspect(PRS);
		expect(asText.channels[0]).not.toHaveProperty("botThreads");
	});
});

describe("DiscordNotifications.inspect — the permissions the bot holds server-wide", () => {
	const me = { body: { id: BOT, username: "holonet" } };
	const guild = (owner: string) => ({ body: { id: GUILD, name: "The Holocron", owner_id: owner } });
	const held = { body: { user: { id: BOT }, roles: ["r1"] } };
	const roleWith = (names: Parameters<typeof permissions>[0]) => ({
		body: [
			{ id: GUILD, name: "@everyone", color: 0, mentionable: false, permissions: "0" },
			{ id: "r1", name: "Holonet", color: 0, mentionable: false, permissions: permissions(names) },
		],
	});
	const BASE_NEEDS = [
		"ViewChannel",
		"SendMessages",
		"ReadMessageHistory",
		"ManageChannels",
		"ManageRoles",
		"ManageWebhooks",
		"ManageGuild",
		"CreatePublicThreads",
		"CreatePrivateThreads",
		"SendMessagesInThreads",
	] as const;
	// An empty channel list first, then the bot's own reads.
	const inspect = async (
		responses: Parameters<typeof makeProvisioner>[0],
		layout: NonNullable<DiscordNotificationsOptions["layout"]> = {}
	) => makeProvisioner([{ body: [] }, ...responses], { guildId: GUILD, layout }).notifs.inspect(layout);

	it("reports nothing missing when the bot's role holds everything", async () => {
		const found = await inspect([me, guild("someone"), held, roleWith([...BASE_NEEDS])]);
		expect(found.botPermissions).toEqual({ missing: [] });
		expect(found).not.toHaveProperty("botPermissionsError");
	});

	it("names what is missing in plain words and carries the invite link that asks for all of it", async () => {
		const found = await inspect([me, guild("someone"), held, roleWith(["ViewChannel", "SendMessages"])]);
		expect(found.botPermissions?.missing).toContain("Manage Webhooks");
		expect(found.botPermissions?.missing).toContain("Read Message History");
		expect(found.botPermissions?.missing).not.toContain("View Channel");
		const link = new URL(found.botPermissions!.inviteUrl!);
		expect(link.searchParams.get("permissions")).toBe(permissions([...BASE_NEEDS]));
		expect(link.searchParams.get("guild_id")).toBe(GUILD);
	});

	it("also asks for what the layout adds: Pin Messages, Manage Threads and Add Reactions", async () => {
		const found = await inspect([me, guild("someone"), held, roleWith([...BASE_NEEDS])], {
			pinned: [{ channel: "rules", content: "x" }],
			categories: [{ name: "BUILD", channels: [{ name: "prs", kind: "forum", starterReactions: ["👍"] }] }],
		});
		expect(found.botPermissions?.missing).toEqual(["Pin Messages", "Manage Threads", "Add Reactions"]);
	});

	it("takes the server's owner as holding everything", async () => {
		const found = await inspect([me, guild(BOT)]);
		expect(found.botPermissions).toEqual({ missing: [] });
	});

	it("takes Administrator as holding everything", async () => {
		const found = await inspect([me, guild("someone"), held, roleWith(["Administrator"])]);
		expect(found.botPermissions).toEqual({ missing: [] });
	});

	it("reports why it could not tell, and keeps the rest of what it read", async () => {
		const found = await inspect([{ status: 403, body: { message: "Missing Access", code: 50001 } }]);
		expect(found.botPermissionsError).toBeTruthy();
		expect(found).not.toHaveProperty("botPermissions");
		expect(found.categories).toEqual([]);
	});
});
