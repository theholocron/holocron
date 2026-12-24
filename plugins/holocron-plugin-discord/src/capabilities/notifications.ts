import {
	AuthError,
	type DiscussionPatch,
	type DiscussionPost,
	type DuplicateDiscussion,
	ElevationRequiredError,
	type EmojiCheck,
	type EnsuredDiscussion,
	type EnsureDiscussionInput,
	type EnsuredResource,
	type EnsureWebhookResult,
	type HideLinkPreviewsInput,
	type HideLinkPreviewsResult,
	layoutEmojis,
	type Notifications,
	type NotificationsAccess,
	type NotificationsApplicationLayout,
	type NotificationsDelivery,
	type NotificationsEveryoneLayout,
	type NotificationsForumTag,
	type NotificationsLayout,
	type NotificationsMember,
	type NotificationsOnboardingLayout,
	type NotificationsPinnedLayout,
	type NotificationsPostedMessage,
	type NotificationsReaction,
	type NotificationsSendOptions,
	type NotificationsServerLayout,
	type NotificationsSignIn,
	type NotificationsWelcomeLayout,
	parseReaction,
	ProviderApiError,
	type ServerInspection,
} from "@theholocron/cli";
import { errorMessage } from "@theholocron/misc-utils";

import { BOT_NEEDS, botNeeds, replaceNeeds } from "../bot-needs.js";
import { decodePng, readDataUri, samePixels } from "../emoji-picture.js";
import {
	ApplicationFlag,
	ChannelType,
	type DiscordBotClient,
	type DiscordChannel,
	type DiscordClient,
	type DiscordDefaultReaction,
	type DiscordEmoji,
	type DiscordForumTag,
	type DiscordOAuthClient,
	type DiscordPermissionOverwrite,
	findVerifiedConnection,
	type ForumTagInput,
	MessageFlag,
	type ModifyApplicationInput,
	type ModifyGuildInput,
	type ModifyRoleInput,
	parseWebhookUrl,
	type PermissionName,
	permissionNames,
	permissions,
} from "../rest.js";
import { chunkLines } from "./chunk-lines.js";
import { DiscordDiscussions } from "./discussions.js";
import { previewAction } from "./link-previews.js";

/** Discord's numeric settings, by the names the layout uses. */
const VERIFICATION = { none: 0, low: 1, medium: 2, high: 3, highest: 4 } as const;
const NOTIFICATIONS = { all: 0, mentions: 1 } as const;
const FILTER = { off: 0, noRoles: 1, all: 2 } as const;
const nameOf = <T extends Record<string, number>>(map: T, value: number | undefined): keyof T | undefined =>
	(Object.keys(map) as Array<keyof T>).find((k) => map[k] === value);

/** The OAuth2 scopes Discord offers an application, as its own application page lists them. Exact, lower-case. */
const SCOPES = new Set([
	"applications.builds.read",
	"applications.commands",
	"applications.commands.permissions.update",
	"applications.entitlements",
	"applications.store.update",
	"bot",
	"connections",
	"email",
	"gdm.join",
	"guilds",
	"guilds.join",
	"guilds.members.read",
	"identify",
	"messages.read",
	"openid",
	"role_connections.write",
	"rpc",
	"rpc.activities.write",
	"rpc.notifications.read",
	"rpc.screenshare.read",
	"rpc.screenshare.write",
	"rpc.video.read",
	"rpc.video.write",
	"rpc.voice.read",
	"rpc.voice.write",
	"webhook.incoming",
]);

/** The locales Discord accepts for a server's preferred language. */
const LOCALES = new Set([
	"id",
	"da",
	"de",
	"en-GB",
	"en-US",
	"es-ES",
	"es-419",
	"fr",
	"hr",
	"it",
	"lt",
	"hu",
	"nl",
	"no",
	"pl",
	"pt-BR",
	"ro",
	"fi",
	"sv-SE",
	"vi",
	"tr",
	"cs",
	"el",
	"bg",
	"ru",
	"uk",
	"hi",
	"th",
	"zh-CN",
	"ja",
	"zh-TW",
	"ko",
]);

/** "applied a, b; " for the start of a message about a step that stopped part-way, or nothing. */
function appliedPrefix(applied: string[]): string {
	return applied.length > 0 ? `applied ${applied.join(", ")}; but ` : "";
}

/** A layout name to Discord's number, undefined when the layout leaves it out; an unknown name is an error, not an omission. */
function s_<T extends Record<string, number>>(name: (keyof T & string) | undefined, map: T): number | undefined {
	if (name === undefined) return undefined;
	if (!Object.hasOwn(map, name))
		throw new Error(`unknown value ${JSON.stringify(name)}; use one of ${Object.keys(map).join(", ")}`);
	return map[name];
}

/** `#rrggbb` to Discord's integer colour. */
function colorToInt(hex: string): number {
	if (!/^#[0-9a-fA-F]{6}$/.test(hex)) throw new Error(`invalid colour ${JSON.stringify(hex)}: use #rrggbb`);
	return Number.parseInt(hex.slice(1), 16);
}

/** Discord's integer colour to `#rrggbb`. 0 is Discord's "no colour", and is what `#000000` means too. */
function colorToHex(color: number): string {
	return `#${color.toString(16).padStart(6, "0")}`;
}

const EMOJI_CDN = "https://cdn.discordapp.com/emojis";

/** Reads a public image: no credentials are sent, the answer must be a success and small. */
async function fetchPublicImage(url: string): Promise<Uint8Array> {
	const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
	if (!res.ok) throw new Error(`the CDN answered ${res.status}`);
	const bytes = new Uint8Array(await res.arrayBuffer());
	if (bytes.length > 1024 * 1024) throw new Error("the CDN image is larger than 1 MiB");
	return bytes;
}

/** An error as one line: the message, plus Discord's own response body when there is one. */
function reason(err: unknown): string {
	return err instanceof ProviderApiError && err.details
		? `${errorMessage(err)}: ${String(err.details).slice(0, 200)}`
		: errorMessage(err);
}

/**
 * What @everyone loses when a channel is read-only. Only sending: Discord refuses (403) any change to the
 * thread permissions on an existing text channel from a bot whose own role lacks them, and Holonet's
 * does. Members can therefore still start threads in a read-only channel until the bot is given those
 * permissions; see {@link THREAD_BITS} for how channels that already carry them are read.
 */
const POST: PermissionName[] = ["SendMessages"];
/** Thread permissions an earlier version denied. Ignored when comparing, so such a channel is not "custom". */
/** `findMessage` reads a channel back in pages of 100, up to 1,000 messages, before it says there is no such post. */
const FIND_MESSAGE_PAGE_SIZE = 100;
const FIND_MESSAGE_MAX_PAGES = 10;
/** `hideLinkPreviews` reads this many of the newest messages unless told otherwise, and never more than the cap. */
const HIDE_PREVIEWS_DEFAULT_LIMIT = 200;
const HIDE_PREVIEWS_MAX_LIMIT = 1000;
/** The ids a `hideLinkPreviews` result lists; the counts cover the rest. */
const HIDE_PREVIEWS_LISTED_IDS = 25;
const THREAD_BITS: PermissionName[] = ["SendMessagesInThreads", "CreatePublicThreads", "CreatePrivateThreads"];
const THREAD_MASK = ~BigInt(permissions(THREAD_BITS));
/** What the bot keeps in a channel it has locked down, so it can still manage it and post. */
const BOT_KEEPS: PermissionName[] = [
	"ViewChannel",
	"SendMessages",
	"ReadMessageHistory",
	"ManageChannels",
	"ManageWebhooks",
];

/**
 * Overwrites as a comparable set: order and the shape of the array do not matter, and the thread
 * permissions are left out (setup does not manage them, so their presence is not a difference).
 */
function overwriteKey(list: readonly DiscordPermissionOverwrite[] | undefined): string {
	return (list ?? [])
		.map((o) => ({ ...o, allow: BigInt(o.allow) & THREAD_MASK, deny: BigInt(o.deny) & THREAD_MASK }))
		.filter((o) => o.allow !== 0n || o.deny !== 0n) // an entry that only held thread permissions says nothing we manage
		.map((o) => `${o.id}:${o.type}:${o.allow}:${o.deny}`)
		.sort()
		.join("|");
}

/**
 * Desired overwrites with the thread permissions of the existing ones laid back in. Discord refuses
 * any change to those from this bot, so a replacement list must carry them over untouched or the
 * whole edit is rejected, even when it changes nothing but what we do manage.
 */
function keepThreadBits(
	desired: DiscordPermissionOverwrite[],
	existing: readonly DiscordPermissionOverwrite[] | undefined
): DiscordPermissionOverwrite[] {
	const threads = ~THREAD_MASK;
	const merged = desired.map((o) => ({ ...o }));
	for (const old of existing ?? []) {
		const allow = BigInt(old.allow) & threads;
		const deny = BigInt(old.deny) & threads;
		if (allow === 0n && deny === 0n) continue;
		const same = merged.find((o) => o.id === old.id && o.type === old.type);
		if (same) {
			same.allow = (BigInt(same.allow) | allow).toString();
			same.deny = (BigInt(same.deny) | deny).toString();
		} else {
			merged.push({ id: old.id, type: old.type, allow: allow.toString(), deny: deny.toString() });
		}
	}
	return merged;
}

/** Options for the Discord `notifications` capability: webhook aliases, the default channel, and the server it provisions. */
export interface DiscordNotificationsOptions {
	/**
	 * Named aliases mapping a logical channel name to its webhook URL.
	 * Allows `send("deploys", msg)` instead of passing the full URL.
	 */
	webhooks?: Record<string, string>;
	/**
	 * Default webhook URL (or alias key) used when `send()` is called
	 * without an explicit channel, or with an empty string.
	 */
	defaultChannel?: string;
	/** Discord server (guild) id that `setup notifications` provisions. Not a secret. */
	guildId?: string;
	/** The server layout `setup notifications` applies. */
	layout?: NotificationsLayout;
	/** A custom API host, for tests. Webhook tokens are only sent to it when `unsafeBotBaseUrl` is also set. */
	baseUrl?: string;
	/** Also send the bot token to `baseUrl`. Off by default so a changed config cannot redirect the bot token to another host; tests that stub the API set it. */
	unsafeBotBaseUrl?: boolean;
}

let idCounter = 0;
/** A snowflake-shaped id for a new onboarding question or answer, which Discord asks the sender to make. */
const newId = (): string => String(((BigInt(Date.now()) - 1420070400000n) << 22n) + BigInt(idCounter++ % 4096));

/** The Discord implementation of the `notifications` capability: sends messages through webhooks and provisions the server's channels, roles and webhooks with the bot. */
export class DiscordNotifications implements Notifications {
	/** The capability this class provides, always `"notifications"`. */
	readonly key = "notifications" as const;
	/** The provider name, `"discord"`. */
	readonly providerName = "discord";

	constructor(
		private readonly client: DiscordClient,
		private readonly opts: DiscordNotificationsOptions,
		/** Memoized thunk — resolves the default webhook URL on the first `send()`. */
		private readonly defaultWebhookUrl: () => string,
		/** Memoized thunk — resolves the bot token on first provisioning call, never on `send()`. */
		private readonly bot: () => DiscordBotClient = () => {
			throw new Error("no Discord bot client configured");
		},
		/** Builds the OAuth client for one redirect URI; needs the application's client secret. */
		private readonly oauth: (redirectUri: string) => Promise<DiscordOAuthClient> = () => {
			throw new Error("no Discord OAuth client configured");
		},
		/** Reads the bytes at a public URL (an emoji on Discord's CDN). Tests pass their own. */
		private readonly fetchImage: (url: string) => Promise<Uint8Array> = fetchPublicImage
	) {}

	/**
	 * Sign a member in with Discord to learn which GitHub account they own. Asks only for `identify` and
	 * `connections`, reads the account Discord has verified, and revokes the token before returning: nothing
	 * about the sign-in is kept.
	 */
	signIn(): NotificationsSignIn {
		return {
			authorizeUrl: async ({ redirectUri, state }) => (await this.oauth(redirectUri)).authorizeUrl({ state }),
			complete: async ({ redirectUri, code }) => {
				const client = await this.oauth(redirectUri);
				const token = await client.exchangeCode(code);
				try {
					const [user, connections] = await Promise.all([
						client.user(token.access_token),
						client.connections(token.access_token),
					]);
					const github = findVerifiedConnection(connections, "github");
					return {
						member: user.id,
						name: user.global_name ?? user.username,
						...(github ? { github: { id: github.id, login: github.name } } : {}),
					};
				} finally {
					// Best effort: a failed revoke must not hide who signed in, and the token expires on its own.
					await client.revoke(token.access_token).catch(() => {});
				}
			},
		};
	}

	get layout(): NotificationsLayout | undefined {
		return this.opts.layout;
	}

	async send(channel: string, message: string): Promise<void> {
		const webhookUrl = this.resolve(channel || this.opts.defaultChannel || "");
		const { id, token } = parseWebhookUrl(webhookUrl);
		await this.client.webhooks.execute(id, token, message);
	}

	/**
	 * Like `send`, but waits for Discord (`?wait=true`) and returns the message, so a thread can be started on it.
	 * It posts through the channel's webhook, resolved as `send` does. When no webhook can be found for it (no alias, no
	 * URL, no `defaultChannel` and no default webhook: the `AuthError` the default webhook throws), it posts as the bot in
	 * the server's channel of that name instead, which is what a machine without the channel's webhook (a GitHub secret
	 * cannot be read back) has. Any other failure is not caught. The message carries the suppress-embeds flag unless
	 * `options.suppressEmbeds` is `false`.
	 */
	async sendWithId(
		channel: string,
		message: string,
		options?: NotificationsSendOptions
	): Promise<NotificationsPostedMessage> {
		const flags = options?.suppressEmbeds === false ? 0 : MessageFlag.SuppressEmbeds;
		const target = channel || this.opts.defaultChannel || "";
		let webhookUrl: string | undefined;
		try {
			webhookUrl = this.resolve(target);
		} catch (err) {
			if (!(err instanceof AuthError) || !target) throw err;
		}
		if (webhookUrl) {
			const { id, token } = parseWebhookUrl(webhookUrl);
			const posted = await this.client.webhooks.executeAndWait(id, token, message, {
				suppressEmbeds: flags !== 0,
			});
			return { id: posted.id, channelId: posted.channel_id };
		}
		// Discord refuses a longer message, and cutting it would drop the marker line a rerun finds it by.
		if (message.length > 2000) {
			throw new Error(`the message is ${message.length} characters; Discord allows up to 2000`);
		}
		const channelId = DiscordNotifications.pickChannelId(await this.channelList(), target, "a posted message");
		const posted = await this.bot().channels.createMessage(channelId, {
			content: message,
			flags,
		});
		return { id: posted.id, channelId: posted.channel_id };
	}

	/**
	 * The newest message whose text contains `marker` among the last 1,000 of the named channel (read a page of 100 at
	 * a time), with the thread started on it. Read with the bot (a webhook cannot read), so it needs the bot token and the server id.
	 */
	async findMessage(channel: string, marker: string): Promise<NotificationsPostedMessage | undefined> {
		const channels = await this.channelList();
		const channelId = DiscordNotifications.pickChannelId(channels, channel, "a message lookup");
		let before: string | undefined;
		for (let page = 0; page < FIND_MESSAGE_MAX_PAGES; page++) {
			const messages = await this.bot().channels.messages(channelId, FIND_MESSAGE_PAGE_SIZE, before);
			const found = messages.find((m) => m.content.includes(marker));
			if (found) {
				return {
					id: found.id,
					channelId: found.channel_id,
					...(found.thread ? { threadId: found.thread.id } : {}),
				};
			}
			// A short page is the start of the channel; otherwise read the page older than the oldest message seen.
			const oldest = messages[messages.length - 1];
			if (messages.length < FIND_MESSAGE_PAGE_SIZE || !oldest) return undefined;
			before = oldest.id;
		}
		return undefined;
	}

	/** Starts a public thread on a message, as the bot. A 403 says the bot needs Create Public Threads in the channel. */
	async startThread(message: NotificationsPostedMessage, name: string): Promise<{ id: string }> {
		const thread = await this.bot().channels.startThread(message.channelId, message.id, {
			name: name.slice(0, 100),
		});
		return { id: thread.id };
	}

	/**
	 * Posts `lines` in a thread as the bot, packed into messages under 2,000 characters without splitting a line. Embeds
	 * are suppressed: a thread of links (a release's packages, each linking to npm) would otherwise unfurl every one of
	 * them into a preview card.
	 */
	async postToThread(threadId: string, lines: string[]): Promise<void> {
		for (const content of chunkLines(lines)) {
			await this.bot().threads.post(threadId, { content, flags: MessageFlag.SuppressEmbeds });
		}
	}

	/** The text of every message in a thread, oldest first. */
	async readThread(threadId: string): Promise<string[]> {
		return (await this.bot().threads.messages(threadId)).map((m) => m.content);
	}

	/**
	 * `holocron doctor`: the bot token is valid and can see the configured server.
	 * Null when no `guildId` is set -- a post-only config has no bot to check. A
	 * `layout` without a `guildId` is a half-written provisioning config, so that
	 * fails instead of passing as post-only.
	 */
	async whoami(): Promise<{ target: string } | null> {
		if (!this.opts.guildId) {
			if (this.opts.layout) {
				throw new Error(
					"`layout` is set but `guildId` is not — add the server id to the discord provider options"
				);
			}
			return null;
		}
		const bot = this.bot();
		const me = await bot.users.me();
		const guild = await bot.guilds.get(this.opts.guildId);
		return { target: `${guild.name} (as ${me.username})` };
	}

	/**
	 * Read-only: what is on the server, for the parts of `layout` we will compare. Webhooks are
	 * listed only for channels the layout gives one (one request each), so the cost scales with
	 * the layout, not with the server.
	 */
	async inspect(layout: NotificationsLayout): Promise<ServerInspection> {
		const bot = this.bot();
		const channels = await this.channelList();
		const categoryName = new Map(
			channels.filter((c) => c.type === ChannelType.Category).map((c) => [c.id, c.name] as const)
		);
		// The server's emoji, read only when a reaction names one: the names a forum's default reaction is spelled with.
		let emojis: string[] | undefined;
		let emojisError: string | undefined;
		const emojiById = new Map<string, string>();
		if (layoutEmojis(layout).length > 0) {
			try {
				const list = await bot.guilds.emojis(this.guild());
				emojis = [];
				for (const e of list) {
					if (!e.id || !e.name) continue;
					emojis.push(e.name);
					emojiById.set(e.id, e.name);
				}
			} catch (err) {
				emojisError = reason(err);
			}
		}
		const reactionText = (r: DiscordDefaultReaction | null | undefined): string | undefined => {
			if (r?.emoji_id)
				return emojiById.get(r.emoji_id) ? `:${emojiById.get(r.emoji_id)}:` : `custom emoji ${r.emoji_id}`;
			return r?.emoji_name || undefined;
		};
		const wantsWebhook = new Set(
			(layout.categories ?? []).flatMap((c) =>
				(c.channels ?? [])
					.filter((ch) => ch.webhook || ch.feeds?.monitoring || ch.feeds?.errors)
					.map((ch) => ch.name.toLowerCase())
			)
		);
		const wantsPrs = new Set(
			(layout.categories ?? []).flatMap((c) =>
				(c.channels ?? [])
					.filter((ch) => ch.feeds?.prs || ch.feeds?.incidents)
					.map((ch) => ch.name.toLowerCase())
			)
		);
		const text = channels.filter(
			(c) => c.type === ChannelType.Text || c.type === ChannelType.Announcement || c.type === ChannelType.Forum
		);
		const found: ServerInspection["channels"] = [];
		for (const c of text) {
			let webhooks: string[] = [];
			let webhookAvatars: string[] = [];
			let webhookIds: Record<string, string> = {};
			let webhooksError: string | undefined;
			if (wantsWebhook.has(c.name.toLowerCase())) {
				// One channel's webhook list failing must not discard everything else that was read.
				try {
					const hooks = await bot.channels.webhooks(c.id);
					webhooks = hooks.map((w) => w.name ?? "");
					webhookAvatars = hooks.filter((w) => w.avatar).map((w) => w.name ?? "");
					webhookIds = Object.fromEntries(hooks.map((w) => [(w.name ?? "").toLowerCase(), w.id]));
				} catch (err) {
					webhooksError = reason(err);
				}
			}
			// The pull-request feed's forum: whether the bot can run it, after the channel's own overwrites.
			let botThreads: { post: boolean; manage: boolean } | undefined;
			let botThreadsError: string | undefined;
			// The `releases` text channel is read the same way: a release's thread needs the bot to create threads there.
			const feedForum = c.type === ChannelType.Forum && wantsPrs.has(c.name.toLowerCase());
			const releasesText = c.type === ChannelType.Text && c.name.toLowerCase() === "releases";
			if (feedForum || releasesText) {
				try {
					botThreads = await this.botThreadsIn(c.permission_overwrites ?? []);
				} catch (err) {
					botThreadsError = reason(err);
				}
			}
			const category = c.parent_id ? categoryName.get(c.parent_id) : undefined;
			found.push({
				name: c.name,
				...(category ? { category } : {}),
				...(c.topic ? { topic: c.topic } : {}),
				...(c.type === ChannelType.Forum
					? {
							kind: "forum" as const,
							tags: (c.available_tags ?? []).map((t) => DiscordNotifications.tagOf(t, emojiById)),
							...(reactionText(c.default_reaction_emoji)
								? { defaultReaction: reactionText(c.default_reaction_emoji)! }
								: {}),
							...(c.default_auto_archive_duration
								? { autoArchiveMinutes: c.default_auto_archive_duration }
								: {}),
						}
					: {}),
				webhooks,
				webhookAvatars,
				webhookIds,
				...(webhooksError ? { webhooksError } : {}),
				...(botThreads ? { botThreads } : {}),
				...(botThreadsError ? { botThreadsError } : {}),
			});
		}
		// Roles are only read when the layout declares some, and a failure is reported on its own.
		let roles: ServerInspection["roles"] = [];
		let rolesError: string | undefined;
		if ((layout.roles ?? []).length > 0) {
			try {
				roles = (await bot.guilds.roles(this.guild())).map((r) => {
					return {
						name: r.name,
						id: r.id,
						mentionable: r.mentionable,
						color: colorToHex(r.color),
						...(r.hoist !== undefined ? { hoist: r.hoist } : {}),
						...(r.permissions !== undefined ? { permissions: permissionNames(r.permissions) } : {}),
					};
				});
			} catch (err) {
				rolesError = reason(err);
			}
		}
		const nameOfChannel = (id: string): string => channels.find((c) => c.id === id)?.name ?? id;
		const channelName = (id: string | null | undefined) => (id ? nameOfChannel(id) : undefined);
		// The server's own settings, only when the layout declares some.
		let server: ServerInspection["server"];
		let serverError: string | undefined;
		if (layout.server) {
			try {
				const guild = await bot.guilds.get(this.guild());
				const verification = nameOf(VERIFICATION, guild.verification_level);
				const defaultNotifications = nameOf(NOTIFICATIONS, guild.default_message_notifications);
				const contentFilter = nameOf(FILTER, guild.explicit_content_filter);
				const systemChannel = channelName(guild.system_channel_id);
				const rulesChannel = channelName(guild.rules_channel_id);
				const updatesChannel = channelName(guild.public_updates_channel_id);
				server = {
					...(verification ? { verification } : {}),
					...(defaultNotifications ? { defaultNotifications } : {}),
					...(contentFilter ? { contentFilter } : {}),
					...(systemChannel ? { systemChannel } : {}),
					...(rulesChannel ? { rulesChannel } : {}),
					...(updatesChannel ? { updatesChannel } : {}),
					community: (guild.features ?? []).includes("COMMUNITY"),
					...(guild.description !== undefined && guild.description !== null
						? { description: guild.description }
						: {}),
					...(guild.preferred_locale ? { locale: guild.preferred_locale } : {}),
				};
			} catch (err) {
				serverError = reason(err);
			}
		}
		let pinned: ServerInspection["pinned"];
		let pinnedError: string | undefined;
		if (layout.pinned) {
			try {
				pinned = await this.pinnedStates(layout.pinned);
			} catch (err) {
				pinnedError = reason(err);
			}
		}
		// The welcome screen and onboarding, each read only when the layout declares it.
		let welcome: ServerInspection["welcome"];
		let welcomeError: string | undefined;
		if (layout.welcome) {
			try {
				const guild = await bot.guilds.get(this.guild());
				const screen = await this.welcomeScreenOf();
				welcome = {
					enabled: (guild.features ?? []).includes("WELCOME_SCREEN_ENABLED"),
					description: screen.description ?? "",
					channels: (screen.welcome_channels ?? []).map((c) => ({
						channel: nameOfChannel(c.channel_id),
						description: c.description,
						...(c.emoji_name ? { emoji: c.emoji_name } : {}),
					})),
				};
			} catch (err) {
				welcomeError = reason(err);
			}
		}
		let onboarding: ServerInspection["onboarding"];
		let onboardingError: string | undefined;
		if (layout.onboarding) {
			try {
				const found = await bot.guilds.onboarding(this.guild());
				const roleOf = (id: string) => roles.find((r) => r.id === id)?.name ?? id;
				onboarding = {
					enabled: found.enabled,
					defaultChannels: found.default_channel_ids.map(nameOfChannel),
					prompts: found.prompts.map((p) => ({
						title: p.title,
						singleSelect: p.single_select,
						required: p.required,
						options: p.options.map((o) => ({
							title: o.title,
							...(o.description ? { description: o.description } : {}),
							...((o.emoji?.name ?? o.emoji_name) ? { emoji: (o.emoji?.name ?? o.emoji_name)! } : {}),
							channels: (o.channel_ids ?? []).map(nameOfChannel),
							roles: (o.role_ids ?? []).map(roleOf),
						})),
					})),
				};
			} catch (err) {
				onboardingError = reason(err);
			}
		}
		// The bot's application and what everyone may do, each read only when the layout declares it.
		let application: ServerInspection["application"];
		let applicationError: string | undefined;
		if (layout.application) {
			try {
				const app = await bot.application.get();
				const install = app.install_params;
				application = {
					...(app.description ? { description: app.description } : {}),
					tags: app.tags ?? [],
					...(install
						? { install: { scopes: install.scopes, permissions: permissionNames(install.permissions) } }
						: {}),
					...(app.terms_of_service_url ? { termsUrl: app.terms_of_service_url } : {}),
					...(app.privacy_policy_url ? { privacyUrl: app.privacy_policy_url } : {}),
					...(app.role_connections_verification_url
						? { roleConnectionsUrl: app.role_connections_verification_url }
						: {}),
					intents: {
						members: DiscordNotifications.membersIntentOn(app.flags ?? 0),
						messageContent: DiscordNotifications.messageContentIntentOn(app.flags ?? 0),
					},
					redirectUris: app.redirect_uris ?? [],
				};
			} catch (err) {
				applicationError = reason(err);
			}
		}
		let everyone: ServerInspection["everyone"];
		let everyoneError: string | undefined;
		if (layout.everyone) {
			try {
				const role = (await bot.guilds.roles(this.guild())).find((r) => r.id === this.guild());
				if (role?.permissions === undefined) throw new Error("the server has no @everyone role to read");
				everyone = { permissions: permissionNames(role.permissions) };
			} catch (err) {
				everyoneError = reason(err);
			}
		}
		// Who can see and post comes from the overwrites already in the channel list: no extra requests.
		const roleName = (id: string): string => roles.find((r) => r.id === id)?.name ?? id;
		found.forEach((entry, i) => {
			entry.access = this.accessOf(text[i]!.permission_overwrites, roleName);
		});
		const categoryAccess: Record<string, Required<NotificationsAccess> | "custom"> = {};
		for (const c of channels.filter((c) => c.type === ChannelType.Category)) {
			categoryAccess[c.name] = this.accessOf(c.permission_overwrites, roleName);
		}
		// What the bot's roles hold server-wide against what `needs()` asks for; read last, from roles of its own.
		let botPermissions: ServerInspection["botPermissions"];
		let botPermissionsError: string | undefined;
		try {
			botPermissions = await this.missingBotPermissions();
		} catch (err) {
			botPermissionsError = reason(err);
		}
		return {
			categories: [...categoryName.values()],
			categoryAccess,
			...(botPermissions ? { botPermissions } : {}),
			...(botPermissionsError ? { botPermissionsError } : {}),
			...(emojis ? { emojis } : {}),
			...(emojisError ? { emojisError } : {}),
			...(server ? { server } : {}),
			...(serverError ? { serverError } : {}),
			...(welcome ? { welcome } : {}),
			...(welcomeError ? { welcomeError } : {}),
			...(pinned ? { pinned } : {}),
			...(pinnedError ? { pinnedError } : {}),
			...(onboarding ? { onboarding } : {}),
			...(onboardingError ? { onboardingError } : {}),
			...(application ? { application } : {}),
			...(applicationError ? { applicationError } : {}),
			...(everyone ? { everyone } : {}),
			...(everyoneError ? { everyoneError } : {}),
			channels: found,
			roles,
			...(rolesError ? { rolesError } : {}),
		};
	}

	/**
	 * What the bot keeps: the usual set, Pin Messages when the layout pins messages, and Manage Threads when it
	 * declares a forum (a post's tags are applied by the bot, and a moderated tag only by someone who can manage threads),
	 * and Add Reactions when a forum has `starterReactions` (without it the bot skips them and the post still gets made).
	 */
	private needs(): PermissionName[] {
		return botNeeds(this.opts.layout);
	}

	/** Where to re-invite the bot so its role holds what `setup` needs. Re-authorising updates the role in place. */
	private async inviteUrl(names: PermissionName[] = this.needs()): Promise<string> {
		const url = new URL("https://discord.com/oauth2/authorize");
		url.searchParams.set("client_id", await this.botId());
		url.searchParams.set("scope", "bot");
		url.searchParams.set("permissions", permissions(names));
		url.searchParams.set("guild_id", this.guild());
		return url.toString();
	}

	/** Changing server settings needs Manage Server; an empty edit proves the bot has it without changing anything. */
	async preflight(layout: NotificationsLayout): Promise<void> {
		if (!layout.server) return;
		try {
			await this.bot().guilds.modify(this.guild(), {});
		} catch (err) {
			throw await this.manageServerHint(err);
		}
	}

	/** The one role with this name, or an error saying why not: two would mean granting something to the wrong members. */
	private static pickRole<R extends { id: string; name: string }>(
		roles: readonly R[],
		name: string,
		who: string
	): string {
		const found = roles.filter((r) => DiscordNotifications.same(r.name, name));
		if (found.length === 0)
			throw new Error(`${who} names the role \`${name}\`, which does not exist on the server yet`);
		if (found.length > 1) {
			throw new Error(
				`${who} names the role \`${name}\`, but ${found.length} roles have that name (ids ${found.map((r) => r.id).join(", ")}) -- delete or rename the extras`
			);
		}
		return found[0]!.id;
	}

	/**
	 * The one text or announcement channel with this name, or an error saying why not. A forum counts only for a
	 * setting that can point at one (`forums`): the welcome screen and onboarding can; a pinned message and the server's
	 * own channels cannot.
	 */
	private static pickChannelId(
		channels: readonly DiscordChannel[],
		name: string,
		who: string,
		forums = false
	): string {
		const named = channels.filter(
			(c) =>
				(c.type === ChannelType.Text ||
					c.type === ChannelType.Announcement ||
					(forums && c.type === ChannelType.Forum)) &&
				DiscordNotifications.same(c.name, name)
		);
		if (named.length === 0)
			throw new Error(`${who} name the channel \`${name}\`, which does not exist on the server yet`);
		// Two channels with one name: the setting could land on either, and doctor only compares names.
		if (named.length > 1) {
			throw new Error(
				`${who} name the channel \`${name}\`, but ${named.length} channels have that name (ids ${named.map((c) => c.id).join(", ")}) -- rename one`
			);
		}
		return named[0]!.id;
	}

	/** True for a 403 that is about permissions, not about the bot being unable to see the server at all. */
	private static missingPermissions(err: unknown): err is ProviderApiError {
		return (
			err instanceof ProviderApiError &&
			err.status === 403 &&
			!/Missing Access|\b50001\b/.test(String(err.details))
		);
	}

	/** An invite link, or nothing when building it needs a request that fails: the advice must not depend on one. */
	private async inviteOrNothing(names?: PermissionName[]): Promise<string | undefined> {
		try {
			return await this.inviteUrl(names);
		} catch {
			return undefined;
		}
	}

	/**
	 * Changing a role's permissions is refused (403) when the role would gain one the bot does not hold itself: Discord
	 * lets a bot give only what it has. The bot's own role is managed by its integration, so it cannot be edited by
	 * hand; re-authorising the bot with the permissions setup needs updates it in place.
	 */
	private async rolePermissionsHint(role: string, err: unknown): Promise<unknown> {
		if (!DiscordNotifications.missingPermissions(err)) return err;
		const link = await this.inviteOrNothing();
		return new Error(
			`role \`${role}\`: Discord refused to change its permissions: a bot can give a role only permissions it holds itself, ` +
				"and the bot's own role is managed by its integration, so it cannot be edited by hand. Re-invite the bot with the " +
				`permissions setup needs${link ? ` (this updates its role in place): ${link}` : " (this updates its role in place)"}`,
			{ cause: err }
		);
	}

	/** Turning community on or off needs Administrator, which is more than the bot should keep. */
	private async communityHint(err: unknown, applied: string[], turningOn: boolean): Promise<unknown> {
		// Any 403 here: without Administrator Discord answers this edit with "Missing Access" (50001) as often as
		// with "Missing Permissions" (50013), and the edit is the same either way.
		if (!(err instanceof ProviderApiError && err.status === 403)) return err;
		const link = await this.inviteOrNothing(["Administrator"]);
		const byHand = turningOn
			? "turn them on once in Discord (Server Settings → Enable Community; setup then keeps everything else in line)"
			: "turn them off once in Discord (Server Settings → Community Settings → Disable Community)";
		const viaBot = link
			? `give Holonet Administrator for one run and take it away again afterwards: ${link}`
			: "re-invite Holonet with the Administrator permission for one run, and take it away again afterwards";
		// Discord's own words stay in the message: a refusal because access to the server was lost looks the same as
		// one for a missing permission, so the operator can tell them apart when Holonet already has Administrator.
		// `setup` reads the links from the error to walk a person through it; the message is for everyone else.
		const revoke = await this.inviteOrNothing();
		return new ElevationRequiredError(
			`${appliedPrefix(applied)}turning community features ${turningOn ? "on" : "off"} was refused (Discord said: ${String(err.details).slice(0, 120)}), ` +
				"which means Holonet lacks the Administrator permission it needs for that. " +
				`Either ${byHand}, or ${viaBot}. If Holonet already has Administrator, check that it is still in the server`,
			{
				permission: "Administrator",
				...(link ? { grantUrl: link } : {}),
				...(revoke ? { revokeUrl: revoke } : {}),
				...(applied.length > 0 ? { applied } : {}),
			},
			{ cause: err }
		);
	}

	/** A 403 on a server edit becomes the explanation and the invite link; anything else is passed on as it is. */
	private async manageServerHint(err: unknown): Promise<unknown> {
		if (!DiscordNotifications.missingPermissions(err)) return err;
		const link = await this.inviteOrNothing();
		return new Error(
			"the bot is not allowed to change server settings: its role lacks Manage Server. Re-invite it with the " +
				`permissions setup needs${link ? ` (this updates its role in place): ${link}` : " (this updates its role in place)"}`,
			{ cause: err }
		);
	}

	async ensureServer(settings: NotificationsServerLayout): Promise<{ updated: string[] }> {
		const bot = this.bot();
		const guild = await bot.guilds.get(this.guild());
		const channels = await this.channelList();
		const idOf = (name: string): string => DiscordNotifications.pickChannelId(channels, name, "server settings");
		const patch: ModifyGuildInput = {};
		const updated: string[] = [];
		const set = <K extends keyof ModifyGuildInput>(
			label: string,
			key: K,
			want: ModifyGuildInput[K],
			have: unknown
		) => {
			if (want !== undefined && want !== have) {
				patch[key] = want;
				updated.push(label);
			}
		};
		set("verification", "verification_level", s_(settings.verification, VERIFICATION), guild.verification_level);
		set(
			"defaultNotifications",
			"default_message_notifications",
			s_(settings.defaultNotifications, NOTIFICATIONS),
			guild.default_message_notifications
		);
		set(
			"contentFilter",
			"explicit_content_filter",
			s_(settings.contentFilter, FILTER),
			guild.explicit_content_filter
		);
		set(
			"systemChannel",
			"system_channel_id",
			settings.systemChannel && idOf(settings.systemChannel),
			guild.system_channel_id
		);
		set(
			"rulesChannel",
			"rules_channel_id",
			settings.rulesChannel && idOf(settings.rulesChannel),
			guild.rules_channel_id
		);
		// Discord refuses to set the updates channel on its own while community is off (even to a channel the bot
		// can see and post in), so when community is being turned on it travels with that edit, below.
		const updatesId = settings.updatesChannel ? idOf(settings.updatesChannel) : undefined;
		const updatesChanged = updatesId !== undefined && updatesId !== guild.public_updates_channel_id;
		set("description", "description", settings.description, guild.description ?? "");
		set("locale", "preferred_locale", settings.locale, guild.preferred_locale);

		const features = guild.features ?? [];
		const community = features.includes("COMMUNITY");
		const toggleCommunity = settings.community !== undefined && settings.community !== community;
		// Sent with the community edit whenever community is being turned on and a channel is configured, even if it
		// matched when we first looked: an admin may have changed it since, and the edit is what makes it stick.
		const updatesWithCommunity = updatesId !== undefined && toggleCommunity && settings.community === true;
		const communityAfter = toggleCommunity ? settings.community === true : community;
		if (updatesChanged && !updatesWithCommunity) {
			// Refused by Discord while community is off, whatever the channel: say so before applying anything.
			if (!communityAfter) {
				throw new Error(
					`\`updatesChannel\` can only be set while community features are on, but they are off and the layout does not turn them on -- add \`community: true\` or remove \`updatesChannel\``
				);
			}
			patch.public_updates_channel_id = updatesId;
			updated.push("updatesChannel");
		}

		// Two requests, because community needs Administrator and one refused field rejects a whole edit:
		// sent together, a bot without it would apply nothing. The ordinary settings need only Manage Server.
		const ordinary = async (): Promise<void> => {
			if (Object.keys(patch).length === 0) return;
			let after: Awaited<ReturnType<DiscordBotClient["guilds"]["modify"]>>;
			try {
				after = await bot.guilds.modify(this.guild(), patch);
			} catch (err) {
				throw await this.manageServerHint(err);
			}
			// Discord answers with the server as it now is: say so if a setting did not take.
			const stuck: string[] = (Object.keys(patch) as Array<keyof ModifyGuildInput>).filter((k) => {
				const got = (after as unknown as Record<string, unknown>)[k];
				return patch[k] !== (k === "description" ? (got ?? "") : got);
			});
			if (stuck.length > 0) {
				throw new Error(
					`sent ${stuck.join(", ")} but the server came back different -- Discord may have refused a part of it`
				);
			}
		};
		const toggle = async (): Promise<void> => {
			if (!toggleCommunity) return;
			// Read the features again now: Discord can only replace the whole list, so a stale one would undo
			// whatever another admin changed since the first read.
			const freshGuild = await bot.guilds.get(this.guild());
			const fresh = freshGuild.features ?? [];
			const wanted = settings.community
				? [...new Set([...fresh, "COMMUNITY"])]
				: fresh.filter((f) => f !== "COMMUNITY");
			// Discord validates a community edit as a whole: it wants the rules and updates channels in the very
			// request that turns it on, even when they are already set (answering 400 GUILD_RULES_CHANNEL_REQUIRED
			// otherwise). So send what the layout names, or what the server has now.
			const turningOn = settings.community === true;
			const rulesSent = turningOn
				? (settings.rulesChannel ? idOf(settings.rulesChannel) : freshGuild.rules_channel_id) || undefined
				: undefined;
			const updatesSent = turningOn
				? (updatesWithCommunity ? updatesId : freshGuild.public_updates_channel_id) || undefined
				: undefined;
			let after: Awaited<ReturnType<DiscordBotClient["guilds"]["modify"]>>;
			try {
				after = await bot.guilds.modify(this.guild(), {
					features: wanted,
					...(rulesSent ? { rules_channel_id: rulesSent } : {}),
					...(updatesSent ? { public_updates_channel_id: updatesSent } : {}),
				});
			} catch (err) {
				throw await this.communityHint(err, updated, settings.community === true);
			}
			const nowFeatures = after.features ?? [];
			if (wanted.includes("COMMUNITY") !== nowFeatures.includes("COMMUNITY")) {
				throw new Error(
					`${appliedPrefix(updated)}sent the community feature but the server came back different -- community ` +
						"features need a rules channel, an updates channel, verification of at least low and the content filter on all members"
				);
			}
			// A feature that was there when we asked and is gone now was lost to someone else's change in between.
			// (Turning it off is left out: Discord drops the features that depend on community by itself.)
			if (settings.community) {
				const lost = fresh.filter((f) => f !== "COMMUNITY" && !nowFeatures.includes(f));
				if (lost.length > 0) {
					throw new Error(
						`turned community on, but the server no longer has ${lost.join(", ")} -- another admin may have changed ` +
							"its features at the same time; check Server Settings and re-run"
					);
				}
			}
			if (settings.rulesChannel && rulesSent && after.rules_channel_id !== rulesSent) {
				throw new Error(
					`${appliedPrefix(updated)}turned community on, but the server did not keep ${settings.rulesChannel} as its rules channel`
				);
			}
			if (updatesWithCommunity && after.public_updates_channel_id !== updatesId) {
				throw new Error(
					`${appliedPrefix(updated)}turned community on, but the server did not keep ${settings.updatesChannel} as its updates channel`
				);
			}
			if (updatesWithCommunity && updatesChanged) updated.push("updatesChannel");
			updated.push("community");
		};
		// Turning community off first: Discord refuses a verification below low or a content filter below
		// all members while it is on, so the settings that relax those can only follow it.
		if (toggleCommunity && settings.community === false) {
			await toggle();
			await ordinary();
		} else {
			await ordinary();
			await toggle();
		}
		return { updated };
	}

	/** What the bot's roles give it server-wide (the owner holds every permission), before any channel overwrite. */
	private async serverPermissions(): Promise<{ owner: boolean; bits: bigint; held: Set<string>; me: string }> {
		const bot = this.bot();
		const me = await this.botId();
		if ((await this.serverOwner()).isBot) return { owner: true, bits: 0n, held: new Set(), me };
		const [member, roles] = await Promise.all([
			bot.guilds.member(this.guild(), me),
			bot.guilds.roles(this.guild()),
		]);
		const held = new Set([this.guild(), ...member.roles]);
		const bits = roles.filter((r) => held.has(r.id)).reduce((all, r) => all | BigInt(r.permissions ?? "0"), 0n);
		return { owner: false, bits, held, me };
	}

	/**
	 * The permissions `needs()` lists that the bot's roles do not give it server-wide, in plain words ("Manage Threads"),
	 * with the invite link that asks for them again when some are missing. The owner and an Administrator hold every
	 * permission. Channel overwrites are not looked at: the forum's own check does that.
	 */
	private async missingBotPermissions(): Promise<{ missing: string[]; inviteUrl?: string }> {
		const { owner, bits } = await this.serverPermissions();
		const has = (name: PermissionName): boolean => {
			const bit = BigInt(permissions([name]));
			return (bits & bit) === bit;
		};
		const missing = owner || has("Administrator") ? [] : [...new Set(this.needs())].filter((n) => !has(n));
		if (missing.length === 0) return { missing: [] };
		return {
			missing: missing.map((n) => n.replace(/([a-z])([A-Z])/g, "$1 $2")),
			inviteUrl: await this.inviteUrl(),
		};
	}

	async holdsPermission(permission: string): Promise<boolean> {
		const { owner, bits } = await this.serverPermissions();
		if (owner) return true;
		const has = (name: PermissionName): boolean => {
			const bit = BigInt(permissions([name]));
			return (bits & bit) === bit;
		};
		// Administrator is every permission at once.
		return has("Administrator") || has(permission as PermissionName);
	}

	/**
	 * What a member holding `bits` through the roles in `held` has in a channel, in the order Discord applies the
	 * channel's overwrites: @everyone, then the roles, then the member itself.
	 */
	private static afterOverwrites(
		bits: bigint,
		held: Set<string>,
		me: string,
		guild: string,
		list: readonly DiscordPermissionOverwrite[]
	): bigint {
		const apply = (now: bigint, found: readonly DiscordPermissionOverwrite[]): bigint => {
			const deny = found.reduce((all, o) => all | BigInt(o.deny), 0n);
			const allow = found.reduce((all, o) => all | BigInt(o.allow), 0n);
			return (now & ~deny) | allow;
		};
		let now = apply(
			bits,
			list.filter((o) => o.id === guild)
		);
		now = apply(
			now,
			list.filter((o) => o.type === 0 && o.id !== guild && held.has(o.id))
		);
		return apply(
			now,
			list.filter((o) => o.type === 1 && o.id === me)
		);
	}

	/**
	 * What the bot can do with the threads of a forum: start posts and reply (`post`) and tag and close them (`manage`).
	 * The owner and an Administrator hold every permission, whatever the forum's overwrites say.
	 */
	private async botThreadsIn(
		overwrites: readonly DiscordPermissionOverwrite[]
	): Promise<{ post: boolean; manage: boolean }> {
		const { owner, bits, held, me } = await this.serverPermissions();
		if (owner || (bits & BigInt(permissions(["Administrator"]))) !== 0n) return { post: true, manage: true };
		const now = DiscordNotifications.afterOverwrites(bits, held, me, this.guild(), overwrites);
		const has = (names: PermissionName[]): boolean => {
			const bit = BigInt(permissions(names));
			return (now & bit) === bit;
		};
		return {
			post: has(["ViewChannel", "CreatePublicThreads", "SendMessagesInThreads"]),
			manage: has(["ManageThreads"]),
		};
	}

	/**
	 * Whether a channel's own overwrites take a permission away from a bot whose roles grant it, in the order Discord
	 * applies them: @everyone, then the bot's roles, then the bot itself. Read fresh, since a person may have just edited them.
	 */
	private async channelDenies(permission: PermissionName, channelId: string): Promise<boolean> {
		const { owner, bits, held, me } = await this.serverPermissions();
		const bit = BigInt(permissions([permission]));
		if (owner || (bits & BigInt(permissions(["Administrator"]))) !== 0n || (bits & bit) !== bit) return false;
		const channel = (await this.bot().guilds.channels(this.guild())).find((c) => c.id === channelId);
		const now = DiscordNotifications.afterOverwrites(
			bits,
			held,
			me,
			this.guild(),
			channel?.permission_overwrites ?? []
		);
		return (now & bit) !== bit;
	}

	/** The messages this bot posted in a channel, pinned or not, among the channel's last hundred. */
	private async ownMessages(channelId: string): Promise<Array<{ id: string; content: string; pinned: boolean }>> {
		const me = await this.botId();
		const recent = await this.bot().channels.messages(channelId, 100);
		return recent
			.filter((m) => m.author?.id === me)
			.map((m) => ({ id: m.id, content: m.content, pinned: m.pinned === true }));
	}

	/**
	 * The layout's text with each `#name` that is one of the server's channels turned into Discord's own link to it
	 * (`<#id>`), so the message shows clickable channels. A name that matches no channel, or more than one, is left as written.
	 */
	private static linkChannels(content: string, channels: readonly DiscordChannel[]): string {
		const idsByName = new Map<string, string[]>();
		for (const c of channels) {
			if (c.type === ChannelType.Category) continue;
			idsByName.set(c.name.toLowerCase(), [...(idsByName.get(c.name.toLowerCase()) ?? []), c.id]);
		}
		// A URL is split out whole, so a fragment inside one is never read as a channel.
		return content
			.split(/(https?:\/\/\S+)/)
			.map((part, i) =>
				i % 2 === 1
					? part
					: part.replace(/(?<=^|[\s([{"'*_~>])#([\p{L}\p{N}_-]+)/giu, (whole, name: string) => {
							const ids = idsByName.get(name.toLowerCase());
							return ids?.length === 1 ? `<#${ids[0]}>` : whole;
						})
			)
			.join("");
	}

	/**
	 * The text of a pinned message. The CLI reads a message's `file` into `content` before it calls the provider, so
	 * the text is only missing when a caller skipped that.
	 */
	private static pinText(pin: NotificationsPinnedLayout): string {
		if (pin.content === undefined) {
			throw new Error(
				`the pinned message for #${pin.channel} has no text: its \`file\` was not read before the layout reached the provider`
			);
		}
		return pin.content;
	}

	/** The layout's messages grouped by channel, in the order the channels first appear, with channel names linked. */
	private static pinsByChannel(
		pinned: NotificationsPinnedLayout[],
		channels: readonly DiscordChannel[]
	): Map<string, string[]> {
		const byChannel = new Map<string, string[]>();
		for (const pin of pinned) {
			const key = pin.channel.toLowerCase();
			const content = DiscordNotifications.linkChannels(DiscordNotifications.pinText(pin), channels);
			byChannel.set(key, [...new Set([...(byChannel.get(key) ?? []), content])]);
		}
		return byChannel;
	}

	/**
	 * What differs in one channel: the declared messages that are not pinned yet, and the bot's pinned messages the
	 * layout does not declare (or declares once and the bot pinned twice). The layout is the whole set of the bot's
	 * pins in a channel it names.
	 */
	private static pinDrift(
		own: Array<{ id: string; content: string; pinned: boolean }>,
		wanted: string[]
	): { missing: string[]; extras: Array<{ id: string }> } {
		// Oldest first, so when a message is pinned twice it is the later copy that goes.
		const pinned = own.filter((m) => m.pinned).sort((a, b) => (BigInt(a.id) < BigInt(b.id) ? -1 : 1));
		const kept = new Set<string>();
		const extras = pinned.filter((m) => {
			if (!wanted.includes(m.content) || kept.has(m.content)) return true;
			kept.add(m.content);
			return false;
		});
		return { missing: wanted.filter((c) => !kept.has(c)), extras };
	}

	/** Whether each pinned message is in place: pinned by this bot with exactly the layout's text, and nothing else of the bot's pinned beside it. */
	private async pinnedStates(
		pinned: NotificationsPinnedLayout[]
	): Promise<Array<{ channel: string; state: "ok" | "missing" | "different" }>> {
		const channels = await this.channelList();
		const verdicts = new Map<string, { missing: Set<string>; extras: number; anyPinned: boolean }>();
		for (const [channel, wanted] of DiscordNotifications.pinsByChannel(pinned, channels)) {
			const own = await this.ownMessages(
				DiscordNotifications.pickChannelId(channels, channel, "pinned messages")
			);
			const drift = DiscordNotifications.pinDrift(own, wanted);
			verdicts.set(channel, {
				missing: new Set(drift.missing),
				extras: drift.extras.length,
				anyPinned: own.some((m) => m.pinned),
			});
		}
		return pinned.map((pin) => {
			const v = verdicts.get(pin.channel.toLowerCase())!;
			const state = v.missing.has(DiscordNotifications.linkChannels(DiscordNotifications.pinText(pin), channels))
				? v.anyPinned
					? "different"
					: "missing"
				: v.extras > 0
					? "different"
					: "ok";
			return { channel: pin.channel, state };
		});
	}

	private discussionStore?: DiscordDiscussions;

	/** The discussion posts of this instance's forum channels, which read each forum once. */
	private discussions(): DiscordDiscussions {
		return (this.discussionStore ??= new DiscordDiscussions({
			bot: () => this.bot(),
			guild: () => this.guild(),
			channels: () => this.channelList(),
			starterReactions: (channel) =>
				this.starterReactionTexts(
					(this.opts.layout?.categories ?? [])
						.flatMap((c) => c.channels ?? [])
						.find((c) => DiscordNotifications.same(c.name, channel))?.starterReactions ?? []
				),
			suppressEmbeds: (channel) =>
				Boolean(
					(() => {
						const feeds = (this.opts.layout?.categories ?? [])
							.flatMap((c) => c.channels ?? [])
							.find((c) => DiscordNotifications.same(c.name, channel))?.feeds;
						return feeds?.prs || feeds?.incidents;
					})()
				),
		}));
	}

	/** Finds the post for a document in a forum channel, or makes it. See {@link DiscordDiscussions}. */
	ensureDiscussion(input: EnsureDiscussionInput): Promise<EnsuredDiscussion> {
		return this.discussions().ensure(input);
	}

	/** The post for a document in a forum channel, or `undefined`. */
	readDiscussion(channel: string, key: string, url?: string): Promise<DiscussionPost | undefined> {
		return this.discussions().read(channel, key, url);
	}

	/** Changes a document's post: its title, its tag, the state last synced, the pull request line. */
	updateDiscussion(channel: string, key: string, patch: DiscussionPatch): Promise<void> {
		return this.discussions().update(channel, key, patch);
	}

	/** Appends a message to a document's post, reopening and closing it again if it was closed. */
	postDiscussionMessage(channel: string, key: string, content: string, opts?: { quiet?: boolean }): Promise<void> {
		return this.discussions().post(channel, key, content, opts);
	}

	/** The text of a post's recent messages, newest first. */
	readDiscussionMessages(channel: string, key: string, limit?: number): Promise<string[]> {
		return this.discussions().messages(channel, key, limit);
	}

	/** Keeps the oldest post for `key` and deletes the others; returns how many it deleted. `refresh` reads the forum again first. */
	dedupeDiscussion(channel: string, key: string, opts?: { refresh?: boolean }): Promise<number> {
		return this.discussions().dedupe(channel, key, opts);
	}

	/** The keys with more than one post in a forum, with how many are beyond the oldest. Deletes nothing. */
	duplicateDiscussions(channel: string): Promise<DuplicateDiscussion[]> {
		return this.discussions().duplicates(channel);
	}

	/** Every discussion post of a forum, read afresh. */
	listDiscussions(channel: string): Promise<DiscussionPost[]> {
		return this.discussions().list(channel);
	}

	/** Deletes a discussion post unless a person has written in it; returns whether it did. */
	deleteDiscussion(channel: string, key: string): Promise<boolean> {
		return this.discussions().remove(channel, key);
	}

	/**
	 * Posts `content` (up to 2000 characters) in a text channel as the bot, without letting it mention anyone. A `#name`
	 * that is one of the server's channels is linked.
	 */
	async postMessage(channel: string, content: string): Promise<void> {
		const channels = await this.channelList();
		const channelId = DiscordNotifications.pickChannelId(channels, channel, "a posted message");
		// Each `#name` that is a channel of the server becomes a link; the cut comes after, so a link is never split.
		const linked = DiscordNotifications.linkChannels(content, channels);
		await this.bot().channels.createMessage(channelId, {
			content: linked.slice(0, 2000),
			flags: MessageFlag.SuppressEmbeds,
		});
	}

	/**
	 * Hides the link-preview cards under the newest messages of a text channel by setting Suppress Embeds on each one
	 * (see {@link previewAction} for which). Who may edit a message depends on who wrote it: a webhook's message is edited
	 * through that webhook (Discord refuses a bot any edit of another author's message, 50005, whatever its permissions),
	 * which works only for a webhook this application made (the channel's webhooks are read once; one made by another app
	 * is counted in `foreign` and left alone), and a message written by a person or by the bot itself is edited by the
	 * bot, which needs Manage Messages for a person's (a 403 of that kind ends the channel's run with the permission named
	 * and an invite link that carries it; any other 403 is reported in Discord's own words). A 429 ends the run with the
	 * count left, a message that is gone (404 through its webhook) is counted in `gone`. Edits go one at a time through the
	 * client, which waits out a short rate limit itself. Reads pages of at most 100, never more than the limit.
	 */
	async hideLinkPreviews(input: HideLinkPreviewsInput): Promise<HideLinkPreviewsResult> {
		const channelId = DiscordNotifications.pickChannelId(
			await this.channelList(),
			input.channel,
			"link-preview cleanups"
		);
		const limit = Math.min(
			HIDE_PREVIEWS_MAX_LIMIT,
			Math.max(1, Math.floor(input.limit ?? HIDE_PREVIEWS_DEFAULT_LIMIT))
		);
		const bot = this.bot();
		const result: HideLinkPreviewsResult = {
			read: 0,
			toHide: 0,
			hidden: 0,
			skipped: 0,
			failed: 0,
			left: 0,
			ids: [],
		};
		const candidates: Array<{ id: string; webhookId?: string }> = [];
		let before: string | undefined;
		while (result.read < limit) {
			const size = Math.min(100, limit - result.read);
			const page = await bot.channels.messages(channelId, size, before);
			for (const message of page) {
				result.read++;
				const action = previewAction(message);
				if (action === "hide") candidates.push({ id: message.id, webhookId: message.webhook_id });
				else if (action === "skip") result.skipped++;
			}
			const oldest = page[page.length - 1];
			// A short page is the start of the channel; otherwise read the page older than the oldest message seen.
			if (page.length < size || !oldest) break;
			before = oldest.id;
		}
		const pending = await this.routeEdits(bot, channelId, input.channel, candidates, result);
		result.toHide = pending.length;
		if (input.dryRun) {
			result.ids = pending.slice(0, HIDE_PREVIEWS_LISTED_IDS).map((p) => p.id);
			return result;
		}
		for (const [index, { id, via }] of pending.entries()) {
			try {
				if (via)
					await this.client.webhooks.editMessage(via.id, via.token, id, {
						flags: MessageFlag.SuppressEmbeds,
					});
				else await bot.channels.editMessage(channelId, id, { flags: MessageFlag.SuppressEmbeds });
			} catch (err) {
				if (err instanceof ProviderApiError && err.status === 429) {
					result.stopped = "rate-limited";
					result.left = pending.length - index;
					result.problem =
						"Discord asked the bot to slow down; run the command again in a minute to continue";
					return result;
				}
				if (via && err instanceof ProviderApiError && err.status === 404) {
					// The message (or its webhook) is gone since it was read: nothing to hide.
					result.gone = (result.gone ?? 0) + 1;
					continue;
				}
				if (!via && err instanceof ProviderApiError && err.status === 403) {
					result.stopped = "forbidden";
					result.failed++;
					result.left = pending.length - index - 1;
					result.problem = /\b50013\b|Missing Permissions/i.test(String(err.details))
						? await this.hideRefused(input.channel)
						: `Discord refused the edit in #${input.channel}: ${reason(err)}${/\b50005\b/.test(String(err.details)) ? " (a bot cannot edit a message another user or webhook wrote)" : ""}`;
					return result;
				}
				result.failed++;
				result.problem ??= `could not hide the preview of message ${id}: ${reason(err)}`;
				continue;
			}
			result.hidden++;
			if (result.ids.length < HIDE_PREVIEWS_LISTED_IDS) result.ids.push(id);
		}
		return result;
	}

	/**
	 * Decides how each message to hide is edited: through the webhook that wrote it when this application made that
	 * webhook, by the bot when a person or the bot wrote it. A message of a webhook another app made is counted in
	 * `result.foreign` and dropped, and when the channel's webhooks cannot be listed each webhook message is counted as
	 * failed and dropped, with the reason in `result.problem`. The channel's webhooks are read once, and only when a message needs them.
	 */
	private async routeEdits(
		bot: DiscordBotClient,
		channelId: string,
		channel: string,
		candidates: Array<{ id: string; webhookId?: string }>,
		result: HideLinkPreviewsResult
	): Promise<Array<{ id: string; via?: { id: string; token: string } }>> {
		const needsWebhooks = candidates.some((c) => c.webhookId);
		let ours = new Map<string, string>();
		let listError: string | undefined;
		if (needsWebhooks) {
			try {
				ours = new Map(
					(await bot.channels.webhooks(channelId)).flatMap((hook) =>
						hook.token ? [[hook.id, hook.token]] : []
					)
				);
			} catch (err) {
				listError = reason(err);
			}
		}
		const routed: Array<{ id: string; via?: { id: string; token: string } }> = [];
		let unlisted = 0;
		for (const { id, webhookId } of candidates) {
			if (!webhookId) routed.push({ id });
			else if (listError) unlisted++;
			else if (ours.has(webhookId)) routed.push({ id, via: { id: webhookId, token: ours.get(webhookId)! } });
			else result.foreign = (result.foreign ?? 0) + 1;
		}
		if (unlisted > 0) {
			result.failed += unlisted;
			result.problem = `could not read the webhooks of #${channel} (${listError}), so ${unlisted} message${unlisted === 1 ? "" : "s"} written by a webhook ${unlisted === 1 ? "was" : "were"} not edited; the bot needs Manage Webhooks there`;
		}
		return routed;
	}

	/** The reason a 403 stopped `hideLinkPreviews`: the bot lacks Manage Messages, with the link that grants it. */
	private async hideRefused(channel: string): Promise<string> {
		const link = await this.inviteOrNothing([...this.needs(), "ManageMessages"]);
		return `Discord refused: the bot lacks Manage Messages in #${channel}, which hiding the previews of a person's messages needs. Re-invite it with that permission${link ? ` (this updates its role in place): ${link}` : ""}, or check the channel's own permissions for it`;
	}

	async ensurePinned(pinned: NotificationsPinnedLayout[]): Promise<{ updated: string[] }> {
		const bot = this.bot();
		const channels = await this.channelList();
		const updated: string[] = [];
		const byChannel = DiscordNotifications.pinsByChannel(pinned, channels);
		// Linking lengthens a message; refuse one Discord would reject before anything is posted.
		for (const [channel, wanted] of byChannel) {
			const long = wanted.find((content) => content.length > 2000);
			if (long) {
				throw new Error(
					`the pinned message for #${channel} is ${long.length} characters once its channel names are linked; Discord allows up to 2000`
				);
			}
		}
		for (const [channel, wanted] of byChannel) {
			const channelId = DiscordNotifications.pickChannelId(channels, channel, "pinned messages");
			const own = await this.ownMessages(channelId);
			const drift = DiscordNotifications.pinDrift(own, wanted);
			if (drift.missing.length === 0 && drift.extras.length === 0) continue;
			let extras = drift.extras;
			for (const content of drift.missing) {
				// A copy a lost answer or a failed pin left unpinned is pinned, not posted a second time.
				const orphan = own.find((m) => !m.pinned && m.content === content);
				const posted = orphan ?? (await bot.channels.createMessage(channelId, { content }));
				try {
					try {
						await bot.channels.pin(channelId, posted.id);
					} catch (err) {
						// A channel at Discord's pin limit has no room for the new one until an obsolete one goes.
						if (
							!(err instanceof ProviderApiError && /\b30003\b/.test(String(err.details))) ||
							extras.length === 0
						)
							throw err;
						for (const old of extras) await bot.channels.deleteMessage(channelId, old.id);
						extras = [];
						await bot.channels.pin(channelId, posted.id);
					}
				} catch (err) {
					// Leave no new unpinned copy behind to be pinned or posted again.
					if (!orphan) await bot.channels.deleteMessage(channelId, posted.id).catch(() => undefined);
					throw await this.pinHint(err, channel);
				}
			}
			// The obsolete ones go only once the new ones are in place: a failure above leaves them pinned.
			for (const old of extras) await bot.channels.deleteMessage(channelId, old.id);
			// Two runs at once can each post the same message: keep the oldest pin of each and drop the rest.
			if (drift.missing.length > 0) {
				const after = DiscordNotifications.pinDrift(await this.ownMessages(channelId), wanted);
				for (const dup of after.extras) await bot.channels.deleteMessage(channelId, dup.id);
			}
			updated.push(`#${channel}`);
		}
		return { updated };
	}

	/** A 403 on pinning becomes the missing permission and a link that grants it, which `setup` can walk a person through. */
	private async pinHint(err: unknown, channel: string): Promise<unknown> {
		if (!DiscordNotifications.missingPermissions(err)) return err;
		// The role may hold it while this channel takes it away: a link cannot fix that, so say where to look.
		const denied = await this.channelDenies(
			"PinMessages",
			DiscordNotifications.pickChannelId(await this.channelList(), channel, "pinned messages")
		).catch(() => false);
		if (denied) {
			return new Error(
				`the bot could not pin the message in #${channel}: its role has Pin Messages, but the channel's permissions take it away. Remove that override under Edit Channel → Permissions, then run setup again`,
				{ cause: err }
			);
		}
		const link = await this.inviteOrNothing([...BOT_NEEDS, "PinMessages"]);
		return new ElevationRequiredError(
			`the bot could not pin the message in #${channel}: its role lacks Pin Messages. Re-invite it with that permission${link ? ` (this updates its role in place): ${link}` : ""}`,
			{
				permission: "PinMessages",
				label: "Pin Messages",
				keep: true,
				...(link ? { grantUrl: link } : {}),
			},
			{ cause: err }
		);
	}

	/** A 403 on the welcome screen or onboarding becomes the likely reason; anything else is passed on. */
	private static communityFeatureHint(err: unknown, what: string): unknown {
		if (!(err instanceof ProviderApiError && err.status === 403)) return err;
		return new Error(
			`the bot is not allowed to change ${what} (Discord said: ${String(err.details).slice(0, 120)}). ` +
				"It needs Manage Server, and the server needs community features on",
			{ cause: err }
		);
	}

	/** The numeric code Discord puts in the JSON body of an error, or undefined when the body is not that. */
	private static codeOf(err: ProviderApiError): unknown {
		try {
			return (JSON.parse(String(err.details)) as { code?: unknown }).code;
		} catch {
			return undefined;
		}
	}

	/** The welcome screen; a server that never had one answers 404 (10069), which is an empty screen. */
	private async welcomeScreenOf(): Promise<Awaited<ReturnType<DiscordBotClient["guilds"]["welcomeScreen"]>>> {
		try {
			return await this.bot().guilds.welcomeScreen(this.guild());
		} catch (err) {
			if (err instanceof ProviderApiError && err.status === 404 && DiscordNotifications.codeOf(err) === 10069) {
				return { description: null, welcome_channels: [] };
			}
			throw err;
		}
	}

	async ensureWelcome(welcome: NotificationsWelcomeLayout): Promise<{ updated: string[] }> {
		const bot = this.bot();
		const channels = await this.channelList();
		const idOf = (name: string): string =>
			DiscordNotifications.pickChannelId(channels, name, "the welcome screen", true);
		const wanted = {
			enabled: welcome.enabled ?? true,
			description: welcome.description,
			welcome_channels: welcome.channels.map((c) => ({
				channel_id: idOf(c.channel),
				description: c.description,
				emoji_name: c.emoji ?? null,
				emoji_id: null,
			})),
		};
		const normalise = (
			list: ReadonlyArray<{
				channel_id: string;
				description: string;
				emoji_name?: string | null;
				emoji_id?: string | null;
			}>
		) => JSON.stringify(list.map((c) => [c.channel_id, c.description, c.emoji_name ?? null, c.emoji_id ?? null]));

		let guild: Awaited<ReturnType<DiscordBotClient["guilds"]["get"]>>;
		let screen: Awaited<ReturnType<DiscordBotClient["guilds"]["welcomeScreen"]>>;
		try {
			guild = await bot.guilds.get(this.guild());
			screen = await this.welcomeScreenOf();
		} catch (err) {
			throw DiscordNotifications.communityFeatureHint(err, "the welcome screen");
		}
		const updated: string[] = [];
		if ((guild.features ?? []).includes("WELCOME_SCREEN_ENABLED") !== wanted.enabled) updated.push("enabled");
		if ((screen.description ?? "") !== wanted.description) updated.push("description");
		if (normalise(screen.welcome_channels ?? []) !== normalise(wanted.welcome_channels)) updated.push("channels");
		if (updated.length === 0) return { updated };

		let after: Awaited<ReturnType<DiscordBotClient["guilds"]["modifyWelcomeScreen"]>>;
		try {
			after = await bot.guilds.modifyWelcomeScreen(this.guild(), wanted);
		} catch (err) {
			throw DiscordNotifications.communityFeatureHint(err, "the welcome screen");
		}
		// Discord answers with the screen as it now is: say so if it did not take.
		if (
			(after.description ?? "") !== wanted.description ||
			normalise(after.welcome_channels ?? []) !== normalise(wanted.welcome_channels)
		) {
			throw new Error(
				"sent the welcome screen but it came back different -- Discord may have refused a part of it"
			);
		}
		// The switch is a guild feature, not part of the screen: read it back too.
		const now = await bot.guilds.get(this.guild());
		if ((now.features ?? []).includes("WELCOME_SCREEN_ENABLED") !== wanted.enabled) {
			throw new Error(
				`sent the welcome screen but it is still ${wanted.enabled ? "off" : "on"} -- Discord may have refused the switch`
			);
		}
		return { updated };
	}

	/** An onboarding prompt reduced to what the layout can state, so the server's and the layout's can be compared. */
	private static onboardingKey(
		prompts: ReadonlyArray<{
			type: number;
			in_onboarding: boolean;
			title: string;
			single_select: boolean;
			required: boolean;
			options: ReadonlyArray<{
				title: string;
				description?: string | null;
				channel_ids?: string[];
				role_ids?: string[];
				emoji?: { name?: string | null } | null;
				emoji_name?: string | null;
			}>;
		}>
	): string {
		return JSON.stringify(
			prompts.map((p) => [
				p.type,
				p.in_onboarding,
				p.title,
				p.single_select,
				p.required,
				p.options.map((o) => [
					o.title,
					o.description ?? "",
					[...(o.channel_ids ?? [])].sort(),
					[...(o.role_ids ?? [])].sort(),
					o.emoji?.name ?? o.emoji_name ?? null,
				]),
			])
		);
	}

	async ensureOnboarding(onboarding: NotificationsOnboardingLayout): Promise<{ updated: string[] }> {
		const bot = this.bot();
		const channels = await this.channelList();
		const channelId = (name: string): string =>
			DiscordNotifications.pickChannelId(channels, name, "onboarding", true);
		const needsRoles = (onboarding.prompts ?? []).some((p) => p.options.some((o) => (o.roles ?? []).length > 0));
		const roles = needsRoles ? await this.roleList() : [];
		const roleId = (name: string): string => DiscordNotifications.pickRole(roles, name, "onboarding");

		let current: Awaited<ReturnType<DiscordBotClient["guilds"]["onboarding"]>>;
		try {
			current = await bot.guilds.onboarding(this.guild());
		} catch (err) {
			throw DiscordNotifications.communityFeatureHint(err, "onboarding");
		}
		const usedIds = new Set<string | undefined>();
		// What the layout leaves out stays as the server has it: the PUT replaces everything, so it must be sent back.
		const prompts =
			onboarding.prompts === undefined
				? current.prompts
				: onboarding.prompts.map((p) => {
						// Discord wants an id on every question and answer: keep the one it has, or make a new one.
						// Each id goes to one item only: a title that repeats gets a new id, not a second copy.
						const had = current.prompts.find((c) => c.title === p.title && !usedIds.has(c.id));
						if (had) usedIds.add(had.id);
						const hadOptions = new Set<string | undefined>();
						return {
							id: had?.id ?? newId(),
							type: 0,
							title: p.title,
							single_select: p.singleSelect ?? false,
							required: p.required ?? false,
							in_onboarding: true,
							options: p.options.map((o) => ({
								id: ((): string => {
									const old = had?.options.find((c) => c.title === o.title && !hadOptions.has(c.id));
									if (old) hadOptions.add(old.id);
									return old?.id ?? newId();
								})(),
								title: o.title,
								description: o.description ?? null,
								channel_ids: (o.channels ?? []).map(channelId),
								role_ids: (o.roles ?? []).map(roleId),
								emoji_name: o.emoji ?? null,
							})),
						};
					});
		const defaultChannels =
			onboarding.defaultChannels === undefined
				? current.default_channel_ids
				: onboarding.defaultChannels.map(channelId);
		const enabled = onboarding.enabled ?? current.enabled;

		const updated: string[] = [];
		if (enabled !== current.enabled) updated.push("enabled");
		if (JSON.stringify([...defaultChannels].sort()) !== JSON.stringify([...current.default_channel_ids].sort())) {
			updated.push("defaultChannels");
		}
		if (DiscordNotifications.onboardingKey(prompts) !== DiscordNotifications.onboardingKey(current.prompts)) {
			updated.push("prompts");
		}
		if (updated.length === 0) return { updated };

		const body = { prompts, default_channel_ids: defaultChannels, enabled, mode: current.mode ?? 0 };
		let after: Awaited<ReturnType<DiscordBotClient["guilds"]["modifyOnboarding"]>>;
		try {
			after = await bot.guilds.modifyOnboarding(this.guild(), body);
		} catch (err) {
			throw DiscordNotifications.communityFeatureHint(err, "onboarding");
		}
		// Discord answers with onboarding as it now is: say so if it did not take.
		if (
			after.enabled !== enabled ||
			JSON.stringify([...after.default_channel_ids].sort()) !== JSON.stringify([...defaultChannels].sort()) ||
			DiscordNotifications.onboardingKey(after.prompts) !== DiscordNotifications.onboardingKey(prompts)
		) {
			throw new Error("sent onboarding but it came back different -- Discord may have refused a part of it");
		}
		return { updated };
	}

	async ensureEveryone(everyone: NotificationsEveryoneLayout): Promise<{ updated: string[] }> {
		const bot = this.bot();
		const role = (await bot.guilds.roles(this.guild())).find((r) => r.id === this.guild());
		if (role?.permissions === undefined) throw new Error("the server has no @everyone role to change");
		const bit = (name: string): bigint => BigInt(permissions([name as PermissionName]));
		const have = BigInt(role.permissions);
		const allow = everyone.allow ?? [];
		const deny = everyone.deny ?? [];
		const want = allow.reduce((acc, n) => acc | bit(n), have);
		const final = deny.reduce((acc, n) => acc & ~bit(n), want);
		if (final === have) return { updated: [] };
		const updated = [...allow.filter((n) => (have & bit(n)) === 0n), ...deny.filter((n) => (have & bit(n)) !== 0n)];
		this.roleLoad = undefined;
		const after = await bot.guilds.modifyRole(this.guild(), role.id, { permissions: String(final) });
		if (after.permissions !== String(final)) {
			throw new Error(
				"sent the @everyone permissions but they came back different -- Discord may have refused a part of it"
			);
		}
		return { updated };
	}

	async ensureApplication(app: NotificationsApplicationLayout): Promise<{ updated: string[]; todo?: string[] }> {
		const bot = this.bot();
		const current = await bot.application.get();
		// Tags and permission names are compared ignoring case; scopes are exact identifiers. Lists, not joined text.
		const set = (list: readonly string[]) => JSON.stringify([...new Set(list.map((n) => n.toLowerCase()))].sort());
		const exact = (list: readonly string[]) => JSON.stringify([...new Set(list)].sort());
		const urls = [
			["termsUrl", "terms_of_service_url"],
			["privacyUrl", "privacy_policy_url"],
			["roleConnectionsUrl", "role_connections_verification_url"],
		] as const;
		const body: ModifyApplicationInput = {};
		const updated: string[] = [];
		if (app.description !== undefined && (current.description ?? "") !== app.description) {
			body.description = app.description;
			updated.push("description");
		}
		if (app.tags !== undefined && set(current.tags ?? []) !== set(app.tags)) {
			body.tags = app.tags;
			updated.push("tags");
		}
		const install = app.install && {
			scopes: app.install.scopes,
			permissions: permissions(app.install.permissions as PermissionName[]),
		};
		const haveInstall = current.install_params;
		if (
			install &&
			(!haveInstall ||
				exact(haveInstall.scopes) !== exact(install.scopes) ||
				haveInstall.permissions !== install.permissions)
		) {
			body.install_params = install;
			updated.push("install");
		}
		for (const [field, key] of urls) {
			if (app[field] !== undefined && (current[key] ?? "") !== app[field]) {
				body[key] = app[field];
				updated.push(field);
			}
		}
		const flagsNow = current.flags ?? 0;
		// Both intents live in the one `flags` field, so each one owns its bit and keeps every other.
		let flagsWanted = flagsNow;
		const membersWanted = app.intents?.members;
		if (membersWanted !== undefined && membersWanted !== DiscordNotifications.membersIntentOn(flagsNow)) {
			// The `Limited` bit is the portal toggle of an unverified app; a verified app's plain bit is Discord's to change.
			flagsWanted = membersWanted
				? flagsWanted | ApplicationFlag.GatewayGuildMembersLimited
				: flagsWanted & ~ApplicationFlag.GatewayGuildMembersLimited;
			updated.push("intents");
		}
		const messageContentWanted = app.intents?.messageContent;
		if (
			messageContentWanted !== undefined &&
			messageContentWanted !== DiscordNotifications.messageContentIntentOn(flagsNow)
		) {
			// Same as above: the `Limited` bit is the unverified app's toggle.
			flagsWanted = messageContentWanted
				? flagsWanted | ApplicationFlag.GatewayMessageContentLimited
				: flagsWanted & ~ApplicationFlag.GatewayMessageContentLimited;
			updated.push("message content intent");
		}
		if (flagsWanted !== flagsNow) body.flags = flagsWanted;
		// The API accepts a write to the redirect URIs and ignores it, so they can only be reported.
		const missing = (app.redirectUris ?? []).filter((uri) => !(current.redirect_uris ?? []).includes(uri));
		const todo = missing.map(
			(uri) =>
				`add ${uri} under OAuth2 → Redirects in the Discord developer portal (the API does not allow setting it)`
		);
		if (updated.length === 0) return { updated, ...(todo.length ? { todo } : {}) };

		let after: Awaited<ReturnType<DiscordBotClient["application"]["modify"]>>;
		try {
			after = await bot.application.modify(body);
		} catch (err) {
			// Discord refuses the whole request, so nothing else in it was applied either.
			if (
				err instanceof ProviderApiError &&
				String(err.details).includes("APPLICATION_INSTALL_NEEDS_PUBLIC_INTEGRATION")
			) {
				throw new Error(
					"Discord only allows an install link on a public application, and this one is private (Public Bot is off). " +
						"Remove `install` from the layout -- a private bot is invited with a link you build, which `setup` prints when a permission is missing -- " +
						"or turn on Public Bot in the developer portal, which lets anyone add the bot",
					{ cause: err }
				);
			}
			throw err;
		}
		// Discord answers with the application as it now is, and ignores a field it does not take: say which.
		const stuck = updated.filter((name) => {
			if (name === "description") return (after.description ?? "") !== app.description;
			if (name === "tags") return set(after.tags ?? []) !== set(app.tags!);
			if (name === "intents")
				return DiscordNotifications.membersIntentOn(after.flags ?? 0) !== app.intents!.members;
			if (name === "message content intent")
				return DiscordNotifications.messageContentIntentOn(after.flags ?? 0) !== app.intents!.messageContent;
			if (name === "install") {
				return (
					!after.install_params ||
					exact(after.install_params.scopes) !== exact(install!.scopes) ||
					after.install_params.permissions !== install!.permissions
				);
			}
			const key = urls.find(([f]) => f === name)![1];
			return (after[key] ?? "") !== app[name as (typeof urls)[number][0]];
		});
		if (stuck.length > 0) {
			throw new Error(
				`sent ${stuck.join(", ")} but Discord did not keep ${stuck.length === 1 ? "it" : "them"} -- ` +
					"it may not accept that field from a bot, so set it in the developer portal"
			);
		}
		return { updated, ...(todo.length ? { todo } : {}) };
	}

	/** Whether the Server Members Intent is on: the unverified app's toggle, or the verified app's own bit. */
	private static membersIntentOn(flags: number): boolean {
		return (flags & (ApplicationFlag.GatewayGuildMembers | ApplicationFlag.GatewayGuildMembersLimited)) !== 0;
	}

	/** Whether the Message Content Intent is on: the unverified app's toggle, or the verified app's own bit. */
	private static messageContentIntentOn(flags: number): boolean {
		return (flags & (ApplicationFlag.GatewayMessageContent | ApplicationFlag.GatewayMessageContentLimited)) !== 0;
	}

	validateLayout(layout: NotificationsLayout): string | undefined {
		const app = layout.application;
		if (app) {
			for (const [name, value] of Object.entries(app.intents ?? {})) {
				if (typeof value !== "boolean") return `application: \`intents.${name}\` must be true or false`;
			}
			if (app.description !== undefined && app.description.length > 400) {
				return `application: \`description\` is ${app.description.length} characters; Discord allows up to 400`;
			}
			if (app.tags !== undefined) {
				if (app.tags.length > 5) return `application: ${app.tags.length} tags; Discord allows up to 5`;
				const long = app.tags.find((t) => t.length > 20);
				if (long !== undefined) return `application: the tag ${JSON.stringify(long)} is over 20 characters`;
			}
			const badRedirect = (app.redirectUris ?? []).find(
				(u) => !/^https:\/\/|^http:\/\/localhost(:\d+)?\//.test(u)
			);
			if (badRedirect !== undefined) {
				return `application: \`redirectUris\` ${JSON.stringify(badRedirect)} must start with https:// (or http://localhost for a local sign-in)`;
			}
			for (const [field, url] of [
				["termsUrl", app.termsUrl],
				["privacyUrl", app.privacyUrl],
				["roleConnectionsUrl", app.roleConnectionsUrl],
			] as const) {
				if (url !== undefined && !/^https:\/\//.test(url)) {
					return `application: \`${field}\` ${JSON.stringify(url)} must start with https://`;
				}
			}
			if (app.install) {
				if (app.install.scopes.length === 0)
					return "application: `install.scopes` is empty; the link needs at least `bot`";
				const unknown = app.install.scopes.find((s) => !SCOPES.has(s));
				if (unknown !== undefined) {
					return `application: \`install.scopes\` has ${JSON.stringify(unknown)}, which is not an OAuth2 scope Discord offers (scopes are lower-case, for example bot, applications.commands)`;
				}
				try {
					permissions(app.install.permissions as PermissionName[]);
				} catch (err) {
					return `application: \`install.permissions\`: ${errorMessage(err)}`;
				}
			}
		}
		if (layout.everyone) {
			try {
				permissions([...(layout.everyone.allow ?? []), ...(layout.everyone.deny ?? [])] as PermissionName[]);
			} catch (err) {
				return `everyone: ${errorMessage(err)}`;
			}
		}
		const questions = layout.onboarding?.prompts?.length ?? 0;
		if (questions > 5) return `onboarding: ${questions} questions; Discord allows up to 5`;
		const welcome = layout.welcome;
		if (welcome) {
			if (welcome.description.length > 140) {
				return `welcome: \`description\` is ${welcome.description.length} characters; Discord allows up to 140`;
			}
			if (welcome.channels.length > 5) {
				return `welcome: ${welcome.channels.length} channels; Discord allows up to 5`;
			}
			const long = welcome.channels.find((c) => c.description.length > 50);
			if (long) {
				return `welcome: the description of \`${long.channel}\` is ${long.description.length} characters; Discord allows up to 50`;
			}
		}
		const long2000 = layout.pinned?.find((p) => (p.content?.length ?? 0) > 2000);
		if (long2000) {
			const from = long2000.file ? ` (from \`${long2000.file}\`)` : "";
			return `pinned: the message for \`${long2000.channel}\`${from} is ${long2000.content!.length} characters; Discord allows up to 2000`;
		}
		const server = layout.server;
		for (const [field, map] of [
			["verification", VERIFICATION],
			["defaultNotifications", NOTIFICATIONS],
			["contentFilter", FILTER],
		] as const) {
			const value = server?.[field];
			if (value !== undefined && !Object.hasOwn(map, value)) {
				return `server: \`${field}\` is ${JSON.stringify(value)}; use one of ${Object.keys(map).join(", ")}`;
			}
		}
		if (server?.community === false && server.updatesChannel !== undefined) {
			return "server: `updatesChannel` can only be set while community features are on; remove it or set `community: true`";
		}
		if (server?.locale !== undefined && !LOCALES.has(server.locale)) {
			return `server: \`locale\` ${JSON.stringify(server.locale)} is not a locale Discord accepts (for example en-US, en-GB, de, fr)`;
		}
		if (server?.community === true && (server.verification === undefined || server.verification === "none")) {
			return "server: community features need `verification` of at least `low`";
		}
		if (server?.community === true && server.contentFilter !== "all") {
			return 'server: community features need `contentFilter: "all"`';
		}
		for (const channel of (layout.categories ?? []).flatMap((c) => c.channels ?? [])) {
			const tags = channel.tags ?? [];
			if (tags.length > 20) return `channel \`${channel.name}\`: ${tags.length} tags; Discord allows up to 20`;
			const long = tags.find((t) => t.name.length > 20);
			if (long)
				return `channel \`${channel.name}\`: the tag \`${long.name}\` is ${long.name.length} characters; Discord allows up to 20`;
		}
		for (const role of layout.roles ?? []) {
			try {
				if (role.color !== undefined) colorToInt(role.color);
				if (role.permissions !== undefined) permissions(role.permissions as PermissionName[]);
			} catch (err) {
				return `role \`${role.name}\`: ${errorMessage(err)}`;
			}
		}
		return undefined;
	}

	private botUser?: Promise<string>;

	private botId(): Promise<string> {
		return (this.botUser ??= this.bot()
			.users.me()
			.then((u) => u.id)
			.catch((err: unknown) => {
				this.botUser = undefined;
				throw err;
			}));
	}

	/**
	 * The overwrites that make a channel look like `access`. The list is exact: it replaces
	 * whatever was set by hand. `[]` (public) when nothing is restricted.
	 */
	private async overwritesFor(access: NotificationsAccess): Promise<DiscordPermissionOverwrite[]> {
		const view = access.view ?? "everyone";
		const post = access.post ?? "everyone";
		const everyoneDeny: PermissionName[] = [
			...(view === "everyone" ? [] : (["ViewChannel"] as PermissionName[])),
			...(post === "everyone" ? [] : POST),
		];
		if (everyoneDeny.length === 0) return [];

		// Only look up roles when a role is actually named; a read-only channel needs no lookup.
		const named = [...(view === "everyone" ? [] : view), ...(post === "everyone" ? [] : post)];
		const roles = named.length > 0 ? await this.roleList() : [];
		const idOf = (name: string): string => DiscordNotifications.pickRole(roles, name, "access");
		const allow = new Map<string, PermissionName[]>();
		const grant = (roleName: string, names: PermissionName[]) => {
			const id = idOf(roleName);
			allow.set(id, [...new Set([...(allow.get(id) ?? []), ...names])]);
		};
		if (view !== "everyone") for (const r of view) grant(r, ["ViewChannel"]);
		if (post !== "everyone") for (const r of post) grant(r, POST);

		const overwrites: DiscordPermissionOverwrite[] = [
			{ id: this.guild(), type: 0, allow: "0", deny: permissions(everyoneDeny) },
			...[...allow].map(([id, names]) => ({ id, type: 0 as const, allow: permissions(names), deny: "0" })),
			{ id: await this.botId(), type: 1, allow: permissions(BOT_KEEPS), deny: "0" },
		];
		return overwrites;
	}

	/**
	 * Read an access back out of a channel's overwrites, naming roles as the layout does. Only
	 * overwrites of the shape {@link overwritesFor} writes can be read back; anything else
	 * (a role-specific deny, a member overwrite, only some of the posting bits) means the
	 * channel's real access is not something the layout can state, and is reported as `"custom"`
	 * rather than guessed at.
	 */
	private accessOf(
		overwrites: readonly DiscordPermissionOverwrite[] | undefined,
		roleName: (id: string) => string
	): Required<NotificationsAccess> | "custom" {
		const list = overwrites ?? [];
		const managed = permissions(["ViewChannel", ...POST]);
		// The thread permissions are not ours to read or write, so they never make an overwrite "custom".
		const unthreaded = (bits: string) => BigInt(bits) & THREAD_MASK;
		const within = (bits: string) => (unthreaded(bits) & ~BigInt(managed)) === 0n;
		const botSignature = permissions(BOT_KEEPS);

		let everyone: DiscordPermissionOverwrite | undefined;
		const roles: DiscordPermissionOverwrite[] = [];
		for (const o of list) {
			if (o.type === 1) {
				// Thread bits on the bot's own overwrite (granted by hand so it can start threads) are not ours either.
				if (unthreaded(o.allow) !== BigInt(botSignature) || unthreaded(o.deny) !== 0n) return "custom";
			} else if (o.id === this.guild()) {
				everyone = o;
			} else {
				roles.push(o);
			}
		}
		if (everyone && (unthreaded(everyone.allow) !== 0n || !within(everyone.deny))) return "custom";
		for (const o of roles) {
			if (unthreaded(o.deny) !== 0n || !within(o.allow)) return "custom";
		}
		const denied = (bit: PermissionName) => everyone !== undefined && permissionNames(everyone.deny).includes(bit);
		const names = (bit: PermissionName) =>
			roles.filter((o) => permissionNames(o.allow).includes(bit)).map((o) => roleName(o.id));
		return {
			view: denied("ViewChannel") ? names("ViewChannel") : "everyone",
			post: denied("SendMessages") ? names("SendMessages") : "everyone",
		};
	}

	/** The server's roles, fetched once and forgotten whenever setup changes a role. */
	private roleLoad?: Promise<Awaited<ReturnType<DiscordBotClient["guilds"]["roles"]>>>;

	private roleList() {
		return (this.roleLoad ??= this.bot()
			.guilds.roles(this.guild())
			.catch((err: unknown) => {
				this.roleLoad = undefined;
				throw err;
			}));
	}

	/** The server this run created, which takes over from `guildId` for the rest of the run. */
	private createdGuild?: string;

	private guild(): string {
		if (this.createdGuild) return this.createdGuild;
		if (!this.opts.guildId) {
			throw new Error(
				"no Discord server id — set `guildId` in the discord provider options in holocron.config.ts"
			);
		}
		// It goes into URLs, so refuse anything that is not a Discord id.
		if (!/^\d{1,20}$/.test(this.opts.guildId)) {
			throw new Error(
				`\`guildId\` ${JSON.stringify(this.opts.guildId)} is not a Discord server id (digits only)`
			);
		}
		return this.opts.guildId;
	}

	/**
	 * The server's channel list, fetched once per instance. Every ensure* call used
	 * to refetch it -- about 40 identical GETs in one setup run -- and Discord
	 * rate-limited the route. Our own creates and edits update the copy, so it
	 * stays accurate for the run; a new run builds a new instance.
	 *
	 * It is the in-flight promise that is shared, not the array: callers that start
	 * while the first fetch is pending all get the same snapshot, so a later
	 * response can never overwrite what an earlier caller added.
	 */
	private channelLoad?: Promise<DiscordChannel[]>;

	private channelList(): Promise<DiscordChannel[]> {
		return (this.channelLoad ??= this.bot()
			.guilds.channels(this.guild())
			.catch((err: unknown) => {
				this.channelLoad = undefined; // a failed fetch must not be remembered
				throw err;
			}));
	}

	/**
	 * Create a channel and add it to the shared list. If the create fails, Discord
	 * may still have applied it (a timeout looks the same as a refusal), so forget the
	 * list: the next ensure refetches the server's real state instead of creating a
	 * duplicate.
	 */
	private async createChannel(
		body: Parameters<DiscordBotClient["guilds"]["createChannel"]>[1]
	): Promise<DiscordChannel> {
		try {
			const made = await this.bot().guilds.createChannel(this.guild(), body);
			(await this.channelList()).push(made);
			return made;
		} catch (err) {
			this.channelLoad = undefined;
			throw err;
		}
	}

	// Discord lower-cases text-channel names on creation, so compare case-insensitively.
	private static same(a: string, b: string): boolean {
		return a.toLowerCase() === b.toLowerCase();
	}

	async ensureCategory(name: string, opts: { access?: NotificationsAccess } = {}): Promise<EnsuredResource> {
		const existing = (await this.channelList()).find(
			(c) => c.type === ChannelType.Category && DiscordNotifications.same(c.name, name)
		);
		const overwrites = opts.access ? await this.overwritesFor(opts.access) : undefined;
		if (existing) {
			if (overwrites && overwriteKey(existing.permission_overwrites) !== overwriteKey(overwrites)) {
				await this.modifyChannel(existing, {
					permission_overwrites: keepThreadBits(overwrites, existing.permission_overwrites),
				});
				return { id: existing.id, created: false, updated: ["access"] };
			}
			return { id: existing.id, created: false };
		}
		const made = await this.createChannel({
			name,
			type: ChannelType.Category,
			...(overwrites ? { permission_overwrites: overwrites } : {}),
		});
		return { id: made.id, created: true };
	}

	/**
	 * Edit a channel and keep the shared list in step; forget the list if the edit may have half-applied.
	 * Discord answers with the channel as it now is: if the overwrites that come back are not the ones we
	 * sent, something else changed it at the same time, so say so instead of reporting success.
	 */
	private async modifyChannel(
		channel: DiscordChannel,
		patch: Parameters<DiscordBotClient["channels"]["modify"]>[1]
	): Promise<void> {
		let after: DiscordChannel;
		try {
			after = await this.bot().channels.modify(channel.id, patch);
		} catch (err) {
			this.channelLoad = undefined; // may have applied; see createChannel
			throw err;
		}
		if (
			patch.permission_overwrites &&
			overwriteKey(after.permission_overwrites) !== overwriteKey(patch.permission_overwrites)
		) {
			this.channelLoad = undefined;
			throw new Error(
				`\`${channel.name}\`: sent its access but the channel came back different -- ` +
					"another setup run may be changing it at the same time; re-run once it has finished"
			);
		}
		Object.assign(channel, patch);
	}

	/**
	 * Find a channel by name. A name can exist in several categories, so with a
	 * parent: prefer the one already there, then an uncategorised one (moved in);
	 * never grab a channel that lives under a different category. Announcement
	 * channels count: reusing one beats creating a same-named text channel.
	 */
	private static findChannel(
		channels: DiscordChannel[],
		name: string,
		parentId?: string,
		forum = false
	): DiscordChannel | undefined {
		const named = channels.filter(
			(c) =>
				(forum
					? c.type === ChannelType.Forum
					: c.type === ChannelType.Text || c.type === ChannelType.Announcement) &&
				DiscordNotifications.same(c.name, name)
		);
		if (!parentId) return named[0];
		return named.find((c) => c.parent_id === parentId) ?? named.find((c) => !c.parent_id);
	}

	/** A forum tag in the layout's terms; a server emoji is `:name:` by `names` (id to name), or `custom emoji <id>` when unknown. */
	private static tagOf(tag: DiscordForumTag, names: ReadonlyMap<string, string>): NotificationsForumTag {
		const text = tag.emoji_id
			? names.has(tag.emoji_id)
				? `:${names.get(tag.emoji_id)}:`
				: `custom emoji ${tag.emoji_id}`
			: tag.emoji_name;
		return { name: tag.name, ...(text ? { emoji: text } : {}), moderated: tag.moderated };
	}

	/** A layout tag's emoji as Discord takes it: `emoji_id` for a server emoji (`ids`, name to id), `emoji_name` for Unicode; never both. */
	private static tagEmoji(
		emoji: string | undefined,
		ids: ReadonlyMap<string, string>
	): { emoji_id: string | null; emoji_name: string | null } {
		if (emoji === undefined) return { emoji_id: null, emoji_name: null };
		const parsed = parseReaction(emoji);
		if (parsed.kind === "unicode") return { emoji_id: null, emoji_name: parsed.value };
		return { emoji_id: ids.get(parsed.name) as string, emoji_name: null };
	}

	/** A layout tag as Discord takes it. */
	private static tagInput(tag: NotificationsForumTag, ids: ReadonlyMap<string, string>, id?: string): ForumTagInput {
		return {
			...(id ? { id } : {}),
			name: tag.name,
			moderated: tag.moderated ?? false,
			...DiscordNotifications.tagEmoji(tag.emoji, ids),
		};
	}

	/**
	 * The ids of the server emoji the tags name, by name, read before anything is written: one the server lacks stops the
	 * run naming it. Reads no emoji when every tag is Unicode.
	 */
	private async tagEmojiIds(tags: readonly NotificationsForumTag[]): Promise<Map<string, string>> {
		const ids = new Map<string, string>();
		for (const tag of tags) {
			const parsed = tag.emoji === undefined ? undefined : parseReaction(tag.emoji);
			if (parsed?.kind === "custom" && !ids.has(parsed.name))
				ids.set(parsed.name, (await this.emojiNamed(parsed.name)).id);
		}
		return ids;
	}

	/**
	 * The forum's tags once the layout's are in: every tag it has already (kept, with the emoji and `moderated` the layout
	 * gives it) and each layout tag it lacks, added. A tag the layout does not list is never removed, since a post
	 * carries it, and keeps its emoji as it is. A server emoji is compared by id. Returns `undefined` when nothing differs.
	 */
	private static mergeTags(
		have: readonly DiscordForumTag[],
		want: readonly NotificationsForumTag[],
		ids: ReadonlyMap<string, string>
	): ForumTagInput[] | undefined {
		let changed = false;
		const merged = have.map((h): ForumTagInput => {
			const w = want.find((t) => DiscordNotifications.same(t.name, h.name));
			if (!w) {
				// Discord may echo the name beside a server emoji's id; it takes exactly one of the two.
				return {
					id: h.id,
					name: h.name,
					moderated: h.moderated,
					emoji_id: h.emoji_id,
					emoji_name: h.emoji_id ? null : h.emoji_name,
				};
			}
			const input = DiscordNotifications.tagInput(w, ids, h.id);
			// A server emoji is the same by id alone (the echoed name is not compared); a Unicode one by its character.
			const sameEmoji = input.emoji_id
				? h.emoji_id === input.emoji_id
				: !h.emoji_id && h.emoji_name === input.emoji_name;
			if (!sameEmoji || (w.moderated ?? false) !== h.moderated) changed = true;
			return input;
		});
		const added = want.filter((w) => !have.some((h) => DiscordNotifications.same(h.name, w.name)));
		if (added.length > 0) changed = true;
		return changed ? [...merged, ...added.map((w) => DiscordNotifications.tagInput(w, ids))] : undefined;
	}

	/**
	 * Finds the text or announcement channel with this name (under the category, when given), or creates it; reports
	 * whether it was created. With `kind: "forum"` it is a forum channel with the layout's tags. Discord cannot turn one
	 * kind into the other and this never deletes, so a channel of the other kind with the name stops the run with the fix.
	 */
	async ensureChannel(input: {
		name: string;
		category?: string;
		topic?: string;
		access?: NotificationsAccess;
		kind?: "text" | "forum";
		tags?: NotificationsForumTag[];
		defaultReaction?: NotificationsReaction;
		autoArchiveMinutes?: number;
	}): Promise<EnsuredResource> {
		const forum = input.kind === "forum";
		const parent = input.category ? (await this.ensureCategory(input.category)).id : undefined;
		const channels = await this.channelList();
		const existing = DiscordNotifications.findChannel(channels, input.name, parent, forum);
		if (!existing && DiscordNotifications.findChannel(channels, input.name, parent, !forum)) {
			throw new Error(
				`\`${input.name}\` exists as ${forum ? "a text channel" : "a forum"}, and Discord cannot turn it into ${forum ? "a forum" : "a text channel"}. Delete it in Discord (its messages go with it), then run setup again`
			);
		}
		// A server emoji is looked up before anything is written, so a name the server lacks stops here with its name.
		const reaction =
			forum && input.defaultReaction !== undefined
				? await this.defaultReactionOf(input.defaultReaction)
				: undefined;
		const tagEmojiIds = forum && input.tags ? await this.tagEmojiIds(input.tags) : new Map<string, string>();
		const overwrites = input.access ? await this.overwritesFor(input.access) : undefined;
		if (existing) {
			// Already there: reconcile what the layout asks for (category, topic, access, tags), leave the rest.
			const updated: string[] = [];
			const patch: Parameters<DiscordBotClient["channels"]["modify"]>[1] = {};
			const tags =
				forum && input.tags
					? DiscordNotifications.mergeTags(existing.available_tags ?? [], input.tags, tagEmojiIds)
					: undefined;
			if (tags) {
				patch.available_tags = tags;
				updated.push("tags");
			}
			if (reaction && !DiscordNotifications.sameReaction(existing.default_reaction_emoji, reaction)) {
				patch.default_reaction_emoji = reaction;
				updated.push("default reaction");
			}
			if (
				forum &&
				input.autoArchiveMinutes !== undefined &&
				existing.default_auto_archive_duration !== input.autoArchiveMinutes
			) {
				patch.default_auto_archive_duration = input.autoArchiveMinutes;
				updated.push("auto-archive");
			}
			if (parent && existing.parent_id !== parent) {
				patch.parent_id = parent;
				updated.push("category");
			}
			if (input.topic !== undefined && (existing.topic ?? "") !== input.topic) {
				patch.topic = input.topic;
				updated.push("topic");
			}
			if (overwrites && overwriteKey(existing.permission_overwrites) !== overwriteKey(overwrites)) {
				patch.permission_overwrites = keepThreadBits(overwrites, existing.permission_overwrites);
				updated.push("access");
			}
			if (updated.length > 0) await this.modifyChannel(existing, patch);
			return { id: existing.id, created: false, ...(updated.length > 0 ? { updated } : {}) };
		}
		const made = await this.createChannel({
			name: input.name,
			type: forum ? ChannelType.Forum : ChannelType.Text,
			...(forum && input.tags
				? { available_tags: input.tags.map((t) => DiscordNotifications.tagInput(t, tagEmojiIds)) }
				: {}),
			...(reaction ? { default_reaction_emoji: reaction } : {}),
			...(forum && input.autoArchiveMinutes !== undefined
				? { default_auto_archive_duration: input.autoArchiveMinutes }
				: {}),
			...(input.topic ? { topic: input.topic } : {}),
			...(parent ? { parent_id: parent } : {}),
			...(overwrites ? { permission_overwrites: overwrites } : {}),
		});
		return { id: made.id, created: true };
	}

	/**
	 * Finds the server emoji with this name or makes it from `image` (a `data:` URI). One that exists is left exactly as it
	 * is (not replaced, renamed or deleted, and the image is not compared with it) unless `replace` is set, which `setup`
	 * does only for an emoji {@link DiscordNotifications.checkEmoji} found different. Making one
	 * needs Create Guild Expressions; without it the error says so and carries the link that invites the bot again asking
	 * for it.
	 *
	 * With `replace`, Discord has no way to change an emoji's image, so a new one is made. Names are unique per server, so
	 * the new emoji is made first under a temporary name (`<name>_new`), the old one deleted, and the new one renamed: a
	 * failure before the delete leaves the old emoji as it was (the new one is removed again), and one after it leaves the
	 * new emoji under the temporary name, which the error gives. The new emoji has a new id, so the caller must read ids
	 * again (forum default reactions and starter reactions are looked up by name each time, so `setup`'s channel step
	 * does). Reactions made with the old emoji disappear with it. Deleting an emoji the bot did not make needs Manage
	 * Guild Expressions; a 403 says so with the invite link.
	 */
	async ensureEmoji(input: { name: string; image: string; replace?: boolean }): Promise<EnsuredResource> {
		const bot = this.bot();
		const guild = this.guild();
		const all = await bot.guilds.emojis(guild);
		const have = all.find((e) => e.id && e.name === input.name);
		if (have?.id && !input.replace) return { id: have.id, created: false };
		if (!have?.id) {
			try {
				const made = await bot.guilds.createEmoji(guild, { name: input.name, image: input.image });
				return { id: made.id!, created: true };
			} catch (err) {
				throw await this.emojiRefused(err, `making emoji \`:${input.name}:\``, "Create Guild Expressions");
			}
		}
		const temporary = `${input.name.slice(0, 28)}_new`;
		const leftover = all.find((e) => e.id && e.name === temporary);
		if (leftover) {
			throw new Error(
				`the server already has an emoji \`:${temporary}:\` (left by an earlier replace that did not finish?); delete or rename it, then run setup again. \`:${input.name}:\` was not touched`
			);
		}
		let made: DiscordEmoji;
		try {
			made = await bot.guilds.createEmoji(guild, { name: temporary, image: input.image });
		} catch (err) {
			throw await this.emojiRefused(err, `replacing emoji \`:${input.name}:\``, "Create Guild Expressions");
		}
		try {
			await bot.guilds.deleteEmoji(guild, have.id);
		} catch (err) {
			await bot.guilds.deleteEmoji(guild, made.id!).catch(() => undefined); // put back what it was; the old emoji is untouched
			throw await this.emojiRefused(
				err,
				`deleting the old emoji \`:${input.name}:\` (the new one was removed again, nothing changed)`,
				"Manage Guild Expressions",
				replaceNeeds(this.opts.layout)
			);
		}
		try {
			await bot.guilds.renameEmoji(guild, made.id!, input.name);
		} catch (err) {
			throw new Error(
				`the old emoji \`:${input.name}:\` was deleted and the new one made, but renaming it failed (${reason(err)}); it is now \`:${temporary}:\` (id ${made.id}) -- rename it to \`${input.name}\` in the server's settings`,
				{ cause: err }
			);
		}
		return { id: made.id!, created: false, updated: ["image"] };
	}

	/**
	 * Whether the server emoji with this name shows `image`. Discord returns no hash of an emoji's picture, so the copy
	 * on its CDN (`cdn.discordapp.com/emojis/<id>.png`, the lossless size of the upload) is read and both pictures are
	 * decoded and compared pixel by pixel with a small tolerance, which also absorbs Discord re-encoding the upload.
	 * Read-only. Anything that stops the comparison (the layout's image is not a PNG, the CDN does not answer, a
	 * picture that cannot be decoded) is `unknown` with the reason, never `different`.
	 */
	async checkEmoji(input: { name: string; image: string }): Promise<EmojiCheck> {
		const have = (await this.bot().guilds.emojis(this.guild())).find((e) => e.id && e.name === input.name);
		if (!have?.id) return { state: "missing" };
		try {
			const want = readDataUri(input.image);
			if (want.mime !== "image/png")
				return { state: "unknown", note: `the layout's image is ${want.mime}, not a PNG` };
			const served = await this.fetchImage(`${EMOJI_CDN}/${have.id}.png?size=128&quality=lossless`);
			return { state: samePixels(decodePng(want.bytes), decodePng(served)) ? "same" : "different" };
		} catch (err) {
			return { state: "unknown", note: reason(err) };
		}
	}

	/** A 403 on an emoji write becomes an error naming the permission with the link that asks for it; anything else passes through. */
	private async emojiRefused(
		err: unknown,
		doing: string,
		permission: string,
		invite: PermissionName[] = this.needs()
	): Promise<unknown> {
		if (!(err instanceof ProviderApiError && err.status === 403)) return err;
		return new Error(
			`Discord refused: the bot lacks ${permission}, which ${doing} needs. Invite it again with it (updates its role in place): ${await this.inviteUrl(invite)}`,
			{ cause: err }
		);
	}

	/** The server emoji with this name, or an error naming it and the two ways to get one. */
	private async emojiNamed(name: string): Promise<DiscordEmoji & { id: string }> {
		const emoji = (await this.bot().guilds.emojis(this.guild())).find((e) => e.id && e.name === name);
		if (!emoji?.id) {
			throw new Error(
				`the server has no emoji named \`:${name}:\`; add it in the server's settings, or give the reaction an \`image\` so setup can make it`
			);
		}
		return emoji as DiscordEmoji & { id: string };
	}

	/** A layout reaction as Discord's default reaction takes it: the emoji id of a server emoji, or the Unicode character; never both. */
	private async defaultReactionOf(reaction: NotificationsReaction): Promise<DiscordDefaultReaction> {
		const parsed = parseReaction(reaction);
		if (parsed.kind === "unicode") return { emoji_id: null, emoji_name: parsed.value };
		return { emoji_id: (await this.emojiNamed(parsed.name)).id, emoji_name: null };
	}

	/**
	 * Whether a forum's default reaction is the wanted one. A server emoji is compared by its id alone (Discord may or may
	 * not echo its name); a Unicode one by its character, with no id.
	 */
	private static sameReaction(
		have: DiscordDefaultReaction | null | undefined,
		want: DiscordDefaultReaction
	): boolean {
		if (want.emoji_id) return have?.emoji_id === want.emoji_id;
		return !have?.emoji_id && have?.emoji_name === want.emoji_name;
	}

	/**
	 * The starter reactions as the text the reaction route takes: the character of a Unicode emoji, `name:id` of a server
	 * one. One the server lacks (or whose list cannot be read) is left out, like any reaction that fails: the post is made
	 * and `doctor notifications` names the missing emoji.
	 */
	private async starterReactionTexts(reactions: NotificationsReaction[]): Promise<string[]> {
		const texts: string[] = [];
		let emojis: DiscordEmoji[] | undefined;
		for (const reaction of reactions) {
			const parsed = parseReaction(reaction);
			if (parsed.kind === "unicode") {
				texts.push(parsed.value);
				continue;
			}
			emojis ??= await this.bot()
				.guilds.emojis(this.guild())
				.catch(() => []);
			const emoji = emojis.find((e) => e.id && e.name === parsed.name);
			if (emoji?.id) texts.push(`${emoji.name}:${emoji.id}`);
		}
		return texts;
	}

	/** Finds the webhook with this name on the channel, or creates it; the optional avatar is the picture it posts with. */
	async ensureWebhook(input: {
		channel: string;
		name: string;
		category?: string;
		avatar?: string;
	}): Promise<EnsureWebhookResult> {
		const bot = this.bot();
		const parent = input.category
			? (await this.channelList()).find(
					(c) => c.type === ChannelType.Category && DiscordNotifications.same(c.name, input.category!)
				)?.id
			: undefined;
		const channel = DiscordNotifications.findChannel(await this.channelList(), input.channel, parent);
		if (!channel) throw new Error(`no channel named \`${input.channel}\` — create it first`);
		const existing = (await bot.channels.webhooks(channel.id)).find((w) =>
			DiscordNotifications.same(w.name ?? "", input.name)
		);
		const hook = existing ?? (await bot.channels.createWebhook(channel.id, { name: input.name }));
		// Discord holds a hash, not the image, so a picture cannot be compared: set it only where there is none.
		const result: EnsureWebhookResult = {
			created: !existing,
			id: hook.id,
			// `url` is only present for webhooks this bot created; otherwise Discord will not say it again.
			...(hook.url ? { url: hook.url } : {}),
		};
		if (input.avatar !== undefined && !hook.avatar) {
			// A failure here must not hide `url`: it is shown once, and the caller still has to store it.
			try {
				await bot.webhooks.modify(hook.id, { avatar: input.avatar });
				result.updated = ["avatar"];
			} catch (err) {
				result.avatarError = reason(err);
			}
		}
		return result;
	}

	/** Deletes a webhook by id (a 404 counts as done); used to undo one this run created. */
	async deleteWebhook(id: string): Promise<void> {
		await this.bot().webhooks.delete(id);
	}

	async checkDelivery(input: {
		channel: string;
		name: string;
		category?: string;
		text: string;
		keep?: boolean;
	}): Promise<NotificationsDelivery> {
		const result: NotificationsDelivery = { posted: false, readBack: false, removed: false, problems: [] };
		const fail = (problem: string): NotificationsDelivery => ({ ...result, problems: [problem] });
		// The webhook token comes from Discord's own API, so it must only go back to Discord. A custom `baseUrl`
		// is for tests; it gets the token only when the operator also opted in to sending the bot token there.
		if (this.opts.baseUrl && !this.opts.unsafeBotBaseUrl) {
			return fail(
				"refusing to send a webhook token to a custom `baseUrl`; remove it, or set `unsafeBotBaseUrl` for a test server"
			);
		}
		let bot: DiscordBotClient;
		let hook: { id: string; token: string; channelId: string };
		let text = input.text;
		try {
			bot = this.bot();
			const channels = await this.channelList();
			let parent: string | undefined;
			if (input.category) {
				parent = channels.find(
					(c) => c.type === ChannelType.Category && DiscordNotifications.same(c.name, input.category!)
				)?.id;
				if (!parent) return fail(`no category named \`${input.category}\``);
			}
			// With a category the channel must be under it: a same-named channel elsewhere is not this one.
			const channel = DiscordNotifications.findChannel(channels, input.channel, parent);
			if (!channel || (parent && channel.parent_id !== parent)) {
				return fail(
					`no channel named \`${input.channel}\`${input.category ? ` under \`${input.category}\`` : ""}`
				);
			}
			const named = (await bot.channels.webhooks(channel.id)).filter((w) =>
				DiscordNotifications.same(w.name ?? "", input.name)
			);
			if (named.length === 0) return fail(`no webhook named \`${input.name}\``);
			// Discord only hands the token to the application that created the webhook; use one that did.
			const usable = named.find((w) => w.token);
			if (!usable?.token) {
				return fail(`webhook \`${input.name}\` was not created by this bot, so its token is hidden`);
			}
			hook = { id: usable.id, token: usable.token, channelId: channel.id };
			// A channel mention renders as a link to the channel itself.
			text = input.text.replaceAll("{channel}", `<#${channel.id}>`);
		} catch (err) {
			return fail(reason(err));
		}
		let messageId: string;
		try {
			messageId = (await this.client.webhooks.executeAndWait(hook.id, hook.token, text)).id;
			result.posted = true;
		} catch (err) {
			result.problems.push(`the post was refused (${reason(err)})`);
			// A lost response can still leave the message behind: look for it, and take it away if it is there.
			try {
				// Only a message whose text is visible and identical is taken for ours; never one with hidden
				// content, which could be a real alert from the same webhook.
				const stray = (await bot.channels.messages(hook.channelId, 100)).find(
					(m) => m.webhook_id === hook.id && m.content === text
				);
				if (stray && input.keep) {
					// The post was meant to stay: it arrived, so leave it, and say the response was lost.
					result.posted = true;
					result.kept = true;
					result.problems.push(
						`the test message ${stray.id} arrived but its response was lost; it was left in place`
					);
				} else if (stray) {
					await bot.channels.deleteMessage(hook.channelId, stray.id);
					result.problems.push(`the test message ${stray.id} had been posted, and was removed`);
				}
			} catch {
				// Nothing more can be done; the refusal above is the finding.
			}
			return result;
		}
		try {
			// A busy channel can push the post out of a short window; ask for the most Discord allows.
			const seen = await bot.channels.messages(hook.channelId, 100);
			// By id, not by text: without the privileged Message Content intent Discord returns an empty `content`
			// for messages the bot did not write, and a webhook's posts count as someone else's.
			result.readBack = seen.some((m) => m.id === messageId);
			if (!result.readBack) result.problems.push("the post was accepted but is not in the channel");
		} catch (err) {
			result.problems.push(`could not read the channel back (${reason(err)})`);
		}
		if (input.keep) {
			result.kept = true;
			return result;
		}
		try {
			await this.client.webhooks.deleteMessage(hook.id, hook.token, messageId);
			result.removed = true;
		} catch (err) {
			result.problems.push(`could not remove the test message ${messageId} (${reason(err)})`);
		}
		return result;
	}

	async createServer(input: { name: string; force?: boolean }): Promise<{ id: string; name: string }> {
		// Asked again in the same run (a retry after an answer was lost): the server is already there, make no second.
		if (this.createdGuild) {
			const existing = await this.bot().guilds.get(this.createdGuild);
			return { id: existing.id, name: existing.name };
		}
		if (this.opts.guildId && !input.force) {
			throw new Error(
				`this config already names a server (\`guildId\` ${this.opts.guildId}); pass --force to create another one`
			);
		}
		// A create whose answer was lost left a server the bot owns: find it by name and reuse it, not make another.
		const found = await this.botOwnedServer(input.name);
		const guild = found ?? (await this.bot().guilds.create({ name: input.name }));
		this.createdGuild = guild.id;
		// The new server has its own channels: nothing read from another one may be reused.
		this.channelLoad = undefined;
		return { id: guild.id, name: guild.name };
	}

	/** A server this bot owns (not one it only belongs to) with exactly this name, read across every page. */
	private async botOwnedServer(name: string): Promise<{ id: string; name: string } | undefined> {
		let after: string | undefined;
		for (;;) {
			const page = await this.bot().users.guilds(after ? { after } : {});
			const hit = page.find((g) => g.owner && g.name === name);
			if (hit) return hit;
			const last = page[page.length - 1];
			if (page.length < 200 || !last) return undefined;
			after = last.id;
		}
	}

	async inviteLink(channelName: string): Promise<string> {
		const channel = DiscordNotifications.findChannel(await this.channelList(), channelName);
		if (!channel) throw new Error(`no channel named \`${channelName}\` to invite into`);
		// One use, one day: it is for the person who is about to own the server.
		const invite = await this.bot().channels.createInvite(channel.id, {
			max_age: 86400,
			max_uses: 1,
			unique: true,
		});
		return `https://discord.gg/${invite.code}`;
	}

	async hasMember(memberId: string): Promise<boolean> {
		try {
			await this.bot().guilds.member(this.guild(), memberId);
			return true;
		} catch (err) {
			// A 404 here means they are not in the server (or the id is wrong), which is the answer.
			if (err instanceof ProviderApiError && err.status === 404) return false;
			throw err;
		}
	}

	async transferServer(memberId: string): Promise<void> {
		await this.bot().guilds.modify(this.guild(), { owner_id: memberId });
	}

	async serverOwner(): Promise<{ id: string; isBot: boolean; name?: string }> {
		// `owner_id` is in Discord's answer but not yet in the client's type.
		const guild = (await this.bot().guilds.get(this.guild())) as { owner_id?: string; name?: string };
		if (!guild.owner_id) throw new Error("Discord did not say who owns the server");
		return {
			id: guild.owner_id,
			isBot: guild.owner_id === (await this.botId()),
			...(guild.name ? { name: guild.name } : {}),
		};
	}

	/** The one role with this name, or an error that says what to fix: none, or more than one. */
	private async roleNamed(name: string): Promise<{ id: string; name: string }> {
		const matches = (await this.bot().guilds.roles(this.guild())).filter((r) =>
			DiscordNotifications.same(r.name, name)
		);
		if (matches.length === 0)
			throw new Error(`no role named \`${name}\` — run \`holocron setup notifications\` to create it`);
		if (matches.length > 1) {
			throw new Error(
				`${matches.length} roles are named \`${name}\` (ids ${matches.map((r) => r.id).join(", ")}) — delete or rename the extras so it is clear which one to manage`
			);
		}
		return matches[0]!;
	}

	async roleMembers(roleName: string): Promise<NotificationsMember[]> {
		const role = await this.roleNamed(roleName);
		try {
			const members = await this.bot().guilds.membersWithRole(this.guild(), role.id);
			return members.flatMap((m) =>
				m.user ? [{ id: m.user.id, ...(m.user.username ? { name: m.user.username } : {}) }] : []
			);
		} catch (err) {
			if (err instanceof ProviderApiError && err.status === 403) {
				throw new Error(
					"Discord refused to list the server's members: switch on the **Server Members Intent** for the bot in the developer portal (Bot → Privileged Gateway Intents), then run this again",
					{ cause: err }
				);
			}
			throw err;
		}
	}

	async addRoleMember(roleName: string, memberId: string): Promise<void> {
		await this.bot().guilds.addMemberRole(this.guild(), memberId, (await this.roleNamed(roleName)).id);
	}

	async removeRoleMember(roleName: string, memberId: string): Promise<void> {
		await this.bot().guilds.removeMemberRole(this.guild(), memberId, (await this.roleNamed(roleName)).id);
	}

	/** Finds the role with this name, or creates it with the given mentionable, color, hoist and permissions settings; reports whether it was created. */
	async ensureRole(input: {
		name: string;
		mentionable?: boolean;
		color?: string;
		hoist?: boolean;
		permissions?: string[];
	}): Promise<EnsuredResource> {
		const bot = this.bot();
		// Validate the declared values before touching anything.
		const color = input.color !== undefined ? colorToInt(input.color) : undefined;
		const wanted = input.permissions !== undefined ? permissions(input.permissions as PermissionName[]) : undefined;
		const matches = (await bot.guilds.roles(this.guild())).filter((r) =>
			DiscordNotifications.same(r.name, input.name)
		);
		// Discord allows two roles with one name; reconciling "the first" would leave the other unmanaged.
		if (matches.length > 1) {
			throw new Error(
				`${matches.length} roles are named \`${input.name}\` (ids ${matches.map((r) => r.id).join(", ")}) — delete or rename the extras so setup knows which one to manage`
			);
		}
		const existing = matches[0];
		if (existing) {
			// Change only what disagrees, so a run on a server that already matches sends nothing.
			const patch: ModifyRoleInput = {};
			const updated: string[] = [];
			if (input.mentionable !== undefined && existing.mentionable !== input.mentionable) {
				patch.mentionable = input.mentionable;
				updated.push("mentionable");
			}
			if (color !== undefined && existing.color !== color) {
				patch.color = color;
				updated.push("colour");
			}
			if (input.hoist !== undefined && (existing.hoist ?? false) !== input.hoist) {
				patch.hoist = input.hoist;
				updated.push("hoist");
			}
			if (wanted !== undefined && existing.permissions !== wanted) {
				patch.permissions = wanted;
				updated.push("permissions");
			}
			if (updated.length > 0) {
				this.roleLoad = undefined;
				const after = await bot.guilds
					.modifyRole(this.guild(), existing.id, patch)
					.catch(async (err: unknown) => {
						throw patch.permissions === undefined ? err : await this.rolePermissionsHint(input.name, err);
					});
				// Discord answers with the role as it now is. If a field we sent is not what comes back, something
				// else changed the role at the same time (or the server dropped it): say so, do not report success.
				const stuck = (
					[
						["mentionable", patch.mentionable, after.mentionable],
						["colour", patch.color, after.color],
						["hoist", patch.hoist, after.hoist],
						["permissions", patch.permissions, after.permissions],
					] as const
				)
					.filter(([, sent, now]) => sent !== undefined && sent !== now)
					.map(([name]) => name);
				if (stuck.length > 0) {
					throw new Error(
						`role \`${input.name}\`: sent ${stuck.join(", ")} but the role came back different -- ` +
							"another setup run may be changing it at the same time; re-run once it has finished"
					);
				}
			}
			return { id: existing.id, created: false, ...(updated.length > 0 ? { updated } : {}) };
		}
		this.roleLoad = undefined;
		const made = await bot.guilds.createRole(this.guild(), {
			name: input.name,
			...(input.mentionable !== undefined ? { mentionable: input.mentionable } : {}),
			...(color !== undefined ? { color } : {}),
			...(input.hoist !== undefined ? { hoist: input.hoist } : {}),
			...(wanted !== undefined ? { permissions: wanted } : {}),
		});
		// Discord lets two roles share a name, so a second run that listed the roles before this one created
		// the role may have created its own. Look again now: if there are two, say so instead of leaving
		// an unmanaged twin behind for a later run to trip over.
		const twins = (await bot.guilds.roles(this.guild())).filter((r) =>
			DiscordNotifications.same(r.name, input.name)
		);
		if (twins.length > 1) {
			throw new Error(
				`created role \`${input.name}\` (id ${made.id}) but ${twins.length} roles now have that name ` +
					`(ids ${twins.map((r) => r.id).join(", ")}) -- another setup run probably created it at the same time; ` +
					"delete the extra one in Discord and re-run"
			);
		}
		return { id: made.id, created: true };
	}

	private resolve(channel: string): string {
		// 1. Named alias
		const alias = this.opts.webhooks?.[channel];
		if (alias) return alias;
		// 2. Raw webhook URL
		if (channel.startsWith("https://")) return channel;
		// 3. defaultChannel option (may itself be an alias or raw URL)
		const def = this.opts.defaultChannel;
		if (def) return this.opts.webhooks?.[def] ?? def;
		// 4. the resolved token (the Discord webhook URL) — resolved lazily here
		return this.defaultWebhookUrl();
	}
}
