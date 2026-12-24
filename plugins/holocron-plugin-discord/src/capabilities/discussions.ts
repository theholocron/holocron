import type {
	DiscussionPatch,
	DiscussionPost,
	DuplicateDiscussion,
	EnsuredDiscussion,
	EnsureDiscussionInput,
} from "@theholocron/cli";

import { ChannelType, type DiscordBotClient, type DiscordChannel, type DiscordThread, MessageFlag } from "../rest.js";
import { findFooter, replaceFooter } from "./footer.js";

/** Discord's cap on the text of one message. */
const MAX_MESSAGE = 2000;

/** The most messages one read of a thread returns. */
const MAX_READ = 100;

/**
 * The line that ends a post's first message and makes it findable and comparable: `-# sync: <key> | <state>`, where
 * `-#` is Discord's small print. `key` is the document's path; `state` is the state the post and the document last
 * agreed on, empty when none. A state is a tag's name, which may hold spaces (`changes requested`).
 */
// Read by `findFooter()` (footer.ts).

/** The paragraph of a first message that names the pull request, as `discussionBody` writes it. */
const PR_LINE = /^PR: \[#\d+\]\(<[^>]*>\)$/m;

/**
 * The first line of a first message, which names the document: its id (`SPEC-0007`), or the id as a link to the file
 * (`[SPEC-0007](<address>)`), as `discussionBody` writes it.
 */
const ID_LINE = /^(?:\[[A-Z]+-\d+\]\(<[^>\n]*>\)|[A-Z]+-\d+)$/;

/** One post found in a forum: the thread, and the text of its first message. */
interface Entry {
	/** The key the footer records: the path of the document the post was made for. */
	key: string;
	thread: DiscordThread;
	/** The first message's text, which holds the footer. */
	content: string;
	/** The state the footer records. */
	synced: string | undefined;
	/** Newer posts that carry the same key, which `dedupe` deletes. */
	duplicates: DiscordThread[];
}

/** What is known of one forum: the posts found so far by key, and how far the reading of it has got. */
interface ForumIndex {
	/** The posts found so far, by key. */
	entries: Map<string, Entry>;
	/** The forum's threads in pages, newest first, started by the first read. */
	pages?: AsyncGenerator<DiscordThread[]>;
	/** The threads of the page last read that are not looked at yet. */
	pending: DiscordThread[];
	/** Whether every thread of the forum has been looked at. */
	done: boolean;
	/** The read in flight, shared by every caller that waits for the forum. */
	step?: Promise<void>;
}

/** What the discussion code needs from the provider around it. */
export interface DiscussionDeps {
	/** The bot client; throws when none is configured. */
	bot: () => DiscordBotClient;
	/** The server id. */
	guild: () => string;
	/** The server's channels, fetched once per run. */
	channels: () => Promise<DiscordChannel[]>;
	/** The reactions the layout wants on the first message of a new post in this forum, as the reaction route takes them (a character, or `name:id`); empty when none. */
	starterReactions?: (channel: string) => string[] | Promise<string[]>;
	/** Whether this forum's messages show no link previews (the pull-request feed's, where they bury the post). */
	suppressEmbeds?: (channel: string) => boolean;
}

/**
 * Discussion posts for documents, in a Discord forum channel: one post per document, found again by the footer of its
 * first message, with the document's state shown as the post's one tag. A forum is read lazily, newest posts first
 * (the active ones, then the archived pages), and only as far as the lookup needs: a post found near the top costs a
 * few calls and not the whole archive. What was read is kept by this instance, and its own writes keep it current.
 * Only `duplicates` and a refreshing `dedupe` read the whole forum.
 */
export class DiscordDiscussions {
	private readonly forums = new Map<string, ForumIndex>();
	/** Every thread whose first message was read, by thread id: its post, or `null` when it holds no footer. */
	private readonly seen = new Map<string, Entry | null>();

	constructor(private readonly deps: DiscussionDeps) {}

	/** The forum channel named `name`, or an error that says how to make it. */
	private async forum(name: string): Promise<DiscordChannel> {
		const found = (await this.deps.channels()).find(
			(c) => c.type === ChannelType.Forum && c.name.toLowerCase() === name.toLowerCase()
		);
		if (!found)
			throw new Error(
				`no forum named \`${name}\` -- declare it in the layout with \`kind: "forum"\` and run setup`
			);
		return found;
	}

	/** The id of the forum's tag named `state`, or an error that lists the tags it has. */
	private tagId(forum: DiscordChannel, state: string): string {
		const tags = forum.available_tags ?? [];
		const tag = tags.find((t) => t.name.toLowerCase() === state.toLowerCase());
		if (!tag) {
			throw new Error(
				`\`${forum.name}\` has no tag named \`${state}\` (it has ${tags.map((t) => `\`${t.name}\``).join(", ") || "none"}) -- add it to the layout and run setup`
			);
		}
		return tag.id;
	}

	/** What is known of a forum, started empty. */
	private index(forum: DiscordChannel): ForumIndex {
		let index = this.forums.get(forum.id);
		if (!index) {
			index = { entries: new Map(), pending: [], done: false };
			this.forums.set(forum.id, index);
		}
		return index;
	}

	/** Looks at the next thread of the forum, reading the next page when the last one is used up. Callers share one read. */
	private advance(forum: DiscordChannel, index: ForumIndex): Promise<void> {
		index.step ??= this.step(forum, index).finally(() => {
			index.step = undefined;
		});
		return index.step;
	}

	private async step(forum: DiscordChannel, index: ForumIndex): Promise<void> {
		const bot = this.deps.bot();
		while (index.pending.length === 0) {
			const pages = (index.pages ??= bot.threads.pages(this.deps.guild(), forum.id));
			const next = await pages.next();
			if (next.done) {
				index.done = true;
				return;
			}
			index.pending = next.value;
		}
		const thread = index.pending.shift()!;
		let entry = this.seen.get(thread.id);
		if (entry === undefined) {
			// A post's first message has the post's id. A post whose opening message is gone has no footer to find it by.
			const first = await bot.channels.message(thread.id, thread.id).catch(() => undefined);
			const footer = first ? findFooter(first.content) : null;
			entry =
				first && footer
					? {
							key: footer.key,
							thread,
							content: first.content,
							synced: footer.synced || undefined,
							duplicates: [],
						}
					: null;
			this.seen.set(thread.id, entry);
		}
		if (entry === null) return;
		entry.thread = thread;
		entry.duplicates = [];
		const held = index.entries.get(entry.key);
		if (!held) {
			index.entries.set(entry.key, entry);
		} else if (BigInt(thread.id) < BigInt(held.thread.id)) {
			// The oldest post (the smallest id) is the one kept.
			entry.duplicates = [held.thread, ...held.duplicates];
			index.entries.set(entry.key, entry);
		} else {
			held.duplicates.push(thread);
		}
	}

	/** Reads the forum, newest posts first, until `done` says what is wanted is known, or the forum is all read. A failed read is not remembered. */
	private async readUntil(forum: DiscordChannel, done: (index: ForumIndex) => boolean): Promise<ForumIndex> {
		const index = this.index(forum);
		try {
			while (!index.done && !done(index)) await this.advance(forum, index);
		} catch (err) {
			this.forums.delete(forum.id);
			throw err;
		}
		return index;
	}

	/** The post for `key` (or the one `url` names), reading no further than the post. */
	private async lookup(forum: DiscordChannel, key: string, url?: string): Promise<Entry | undefined> {
		const index = await this.readUntil(forum, (i) => DiscordDiscussions.find(i.entries, key, url) !== undefined);
		return DiscordDiscussions.find(index.entries, key, url);
	}

	/** The forum read to the end, which is what knowing every duplicate takes. */
	private all(forum: DiscordChannel): Promise<ForumIndex> {
		return this.readUntil(forum, () => false);
	}

	/** A post as the caller sees it: its address, the one tag it carries as its state, and what it last synced. */
	private view(forum: DiscordChannel, entry: Entry): DiscussionPost {
		const names = (entry.thread.applied_tags ?? []).map(
			(id) => (forum.available_tags ?? []).find((t) => t.id === id)?.name
		);
		const state = names.length === 1 ? names[0] : undefined;
		return {
			url: `https://discord.com/channels/${this.deps.guild()}/${entry.thread.id}`,
			key: entry.key,
			title: entry.thread.name,
			...(state ? { state } : {}),
			...(entry.synced ? { synced: entry.synced } : {}),
			...(PR_LINE.test(entry.content) ? { prLine: PR_LINE.exec(entry.content)![0] } : {}),
			...(ID_LINE.test(entry.content.split("\n")[0]!) ? { idLine: entry.content.split("\n")[0] } : {}),
			...(entry.thread.thread_metadata.locked ? { closed: true } : {}),
			...(entry.duplicates.length > 0 ? { duplicates: entry.duplicates.length } : {}),
		};
	}

	/** The first message for a post: the body, cut to fit, then the footer. */
	private static message(body: string, key: string, synced: string): string {
		const footer = `-# sync: ${key} | ${synced}`;
		const room = MAX_MESSAGE - footer.length - 2;
		const text = body.length > room ? `${body.slice(0, room - 1)}…` : body;
		return `${text}\n\n${footer}`;
	}

	/**
	 * `content` with its pull request line set to `line`: replaced where it is, added after the other paragraphs when the
	 * message names none, taken out when `line` is empty. Every other paragraph and the footer stay as they were.
	 */
	private static withPrLine(content: string, line: string): string {
		const footer = findFooter(content)!;
		const body = content.slice(0, footer.index).trimEnd();
		const paragraphs = (body ? body.split("\n\n") : []).filter((p) => !PR_LINE.test(p));
		if (line) paragraphs.push(line);
		const next = [...paragraphs, footer.text].join("\n\n");
		if (next.length > MAX_MESSAGE) {
			throw new Error(`the pull request line would take the first message past ${MAX_MESSAGE} characters`);
		}
		return next;
	}

	/**
	 * `content` with its first line, which names the document, set to `line`. Every other paragraph and the footer stay as
	 * they were. A message that does not start with an id is refused rather than guessed at.
	 */
	private static withIdLine(content: string, line: string): string {
		const first = content.split("\n")[0]!;
		if (!ID_LINE.test(first)) throw new Error("the first message does not start with the document's id");
		const next = `${line}${content.slice(first.length)}`;
		if (next.length > MAX_MESSAGE) {
			throw new Error(`the id line would take the first message past ${MAX_MESSAGE} characters`);
		}
		return next;
	}

	/**
	 * The post for `key`; failing that, the one a recorded address names, which is the document's post when its file has
	 * moved. Only a post of this forum is found, and a malformed or foreign address names none.
	 */
	private static find(posts: Map<string, Entry>, key: string, url: string | undefined): Entry | undefined {
		const direct = posts.get(key);
		if (direct) return direct;
		const thread = url ? /\/channels\/\d+\/(\d+)\/?$/.exec(url)?.[1] : undefined;
		return thread === undefined ? undefined : [...posts.values()].find((e) => e.thread.id === thread);
	}

	/** Find the post for `key`, or make it in the state asked for. */
	async ensure(input: EnsureDiscussionInput): Promise<EnsuredDiscussion> {
		const forum = await this.forum(input.channel);
		const existing = await this.lookup(forum, input.key, input.url);
		if (existing) {
			// Found by its address, not its key: the file moved, so the post follows it instead of being made again.
			const moved = existing.key !== input.key;
			if (moved) await this.update(input.channel, existing.key, { key: input.key });
			return { post: this.view(forum, existing), created: false, ...(moved ? { rekeyed: true } : {}) };
		}

		const tag = this.tagId(forum, input.state);
		const content = DiscordDiscussions.message(input.body, input.key, input.state);
		const made = await this.deps.bot().threads.createForumPost(forum.id, {
			name: input.title,
			applied_tags: [tag],
			message: { content, ...this.flags(input.channel, input.quiet) },
		});
		await this.react(made.id, input.channel);
		// A closed post is made open and closed straight after: a post cannot be made archived.
		const thread = input.closed
			? { ...made, ...(await this.deps.bot().threads.modify(made.id, { archived: true, locked: true })) }
			: made;
		const entry: Entry = { key: input.key, thread, content, synced: input.state, duplicates: [] };
		this.seen.set(made.id, entry);
		this.index(forum).entries.set(input.key, entry);
		return { post: this.view(forum, entry), created: true };
	}

	/** The `flags` a message in `channel` carries: no notification when `quiet`, no link previews in a feed forum. */
	private flags(channel: string, quiet?: boolean): { flags?: number } {
		const flags =
			(quiet ? MessageFlag.SuppressNotifications : 0) |
			(this.deps.suppressEmbeds?.(channel) ? MessageFlag.SuppressEmbeds : 0);
		return flags === 0 ? {} : { flags };
	}

	/** The `flags` of an edit: only the link previews can be changed on a message already sent. */
	private editFlags(channel: string): { flags?: number } {
		return this.deps.suppressEmbeds?.(channel) ? { flags: MessageFlag.SuppressEmbeds } : {};
	}

	/**
	 * Puts the layout's starter reactions on the first message of a post just made (its id is the post's). One that
	 * fails (the bot lacks Add Reactions, an emoji Discord does not know) is skipped: the post is already made, and a
	 * missing reaction must not fail the sync.
	 */
	private async react(post: string, channel: string): Promise<void> {
		for (const emoji of (await this.deps.starterReactions?.(channel)) ?? []) {
			await this.deps
				.bot()
				.channels.addReaction(post, post, emoji)
				.catch(() => undefined);
		}
	}

	/** The post for `key` (or the one `url` names, when the file moved), or `undefined`. It writes nothing. */
	async read(channel: string, key: string, url?: string): Promise<DiscussionPost | undefined> {
		const forum = await this.forum(channel);
		const entry = await this.lookup(forum, key, url);
		return entry ? this.view(forum, entry) : undefined;
	}

	/**
	 * Change the post for `key`: its key (the file moved), its title, its tag, whether it is closed, the state it
	 * records as last synced, the line that names the pull request, and the line that names the document (the id, plain or as a link). A closed post is archived and locked. To write to one it is unarchived first and closed again after, and one that is
	 * being reopened is unarchived and unlocked.
	 */
	async update(channel: string, key: string, patch: DiscussionPatch): Promise<void> {
		const forum = await this.forum(channel);
		const entry = await this.lookup(forum, key);
		if (!entry) throw new Error(`no discussion post for \`${key}\` in \`${channel}\``);
		const posts = this.index(forum).entries;
		const bot = this.deps.bot();
		const thread = entry.thread;
		const wasClosed = thread.thread_metadata.locked;
		const wantClosed = patch.closed ?? wasClosed;
		const reopening = wasClosed && !wantClosed;

		const change: Parameters<DiscordBotClient["threads"]["modify"]>[1] = {};
		if (patch.title !== undefined && patch.title !== thread.name) change.name = patch.title;
		if (patch.state !== undefined) change.applied_tags = [this.tagId(forum, patch.state)];
		const nextKey = patch.key ?? key;
		const footerEdited = nextKey !== key || (patch.synced !== undefined && patch.synced !== entry.synced);
		const base =
			patch.body === undefined ? entry.content : DiscordDiscussions.message(patch.body, key, entry.synced ?? "");
		const withPr = patch.prLine === undefined ? base : DiscordDiscussions.withPrLine(base, patch.prLine);
		const withId = patch.idLine === undefined ? withPr : DiscordDiscussions.withIdLine(withPr, patch.idLine);
		const edited = footerEdited || withId !== entry.content;
		// An archived post is written to by unarchiving it, and it is only unarchived for that: one Discord archived for
		// being quiet stays archived when there is nothing to write.
		if ((Object.keys(change).length > 0 || edited || reopening) && thread.thread_metadata.archived) {
			change.archived = false;
		}
		if (reopening) change.locked = false;
		if (Object.keys(change).length > 0) {
			entry.thread = { ...thread, ...(await bot.threads.modify(thread.id, change)) };
		}
		if (edited) {
			const synced = patch.synced ?? entry.synced ?? "";
			const content = replaceFooter(withId, `-# sync: ${nextKey} | ${synced}`);
			// Edited on every write, so a post made before the feed hid its previews loses them on its next delivery.
			await bot.channels.editMessage(thread.id, thread.id, { content, ...this.editFlags(channel) });
			entry.content = content;
			entry.synced = synced || undefined;
			if (nextKey !== key) {
				posts.delete(key);
				entry.key = nextKey;
				posts.set(nextKey, entry);
			}
		}
		// Closed last, so the writes above are not refused; again if they had to unarchive it.
		if (wantClosed && (!wasClosed || change.archived === false)) {
			entry.thread = {
				...entry.thread,
				...(await bot.threads.modify(thread.id, { archived: true, locked: true })),
			};
		}
	}

	/**
	 * Append a message to the post for `key`, mentioning no one. A post that is archived or locked is unarchived and
	 * unlocked for the write and put back as it was, also when the write fails.
	 */
	async post(channel: string, key: string, content: string, opts: { quiet?: boolean } = {}): Promise<void> {
		const entry = await this.lookup(await this.forum(channel), key);
		if (!entry) throw new Error(`no discussion post for \`${key}\` in \`${channel}\``);
		const bot = this.deps.bot();
		const { archived, locked } = entry.thread.thread_metadata;
		const reopen = archived || locked;
		if (reopen) {
			entry.thread = {
				...entry.thread,
				...(await bot.threads.modify(entry.thread.id, { archived: false, locked: false })),
			};
		}
		try {
			const text = content.length > MAX_MESSAGE ? `${content.slice(0, MAX_MESSAGE - 1)}…` : content;
			await bot.channels.createMessage(entry.thread.id, {
				content: text,
				...this.flags(channel, opts.quiet),
			});
		} finally {
			if (reopen) {
				entry.thread = {
					...entry.thread,
					...(await bot.threads.modify(entry.thread.id, { archived, locked })),
				};
			}
		}
	}

	/** The text of the recent messages of the post for `key`, newest first; empty when there is no post. */
	async messages(channel: string, key: string, limit = 50): Promise<string[]> {
		const entry = await this.lookup(await this.forum(channel), key);
		if (!entry) return [];
		const found = await this.deps.bot().channels.messages(entry.thread.id, Math.min(Math.max(limit, 1), 100));
		return found.map((m) => m.content);
	}

	/** The keys with more than one post in the forum, read afresh, with how many are beyond the oldest. Deletes nothing. */
	async duplicates(channel: string): Promise<DuplicateDiscussion[]> {
		const forum = await this.forum(channel);
		this.forums.delete(forum.id);
		return [...(await this.all(forum)).entries.values()]
			.filter((entry) => entry.duplicates.length > 0)
			.map((entry) => ({ key: entry.key, extra: entry.duplicates.length }))
			.sort((a, b) => a.key.localeCompare(b.key));
	}

	/** Every post of the forum that records a key (the oldest of a key), as this instance has them, in key order. Writes nothing. */
	async list(channel: string): Promise<DiscussionPost[]> {
		const forum = await this.forum(channel);
		return [...(await this.all(forum)).entries.values()]
			.map((entry) => this.view(forum, entry))
			.sort((a, b) => a.key!.localeCompare(b.key!));
	}

	/**
	 * Delete the post for `key`, unless a person wrote in it: every message must be a bot's or a webhook's. A thread
	 * with as many messages as one read returns is kept too, since the rest were not seen. Returns whether it deleted.
	 */
	async remove(channel: string, key: string): Promise<boolean> {
		const forum = await this.forum(channel);
		const entry = await this.lookup(forum, key);
		if (!entry) return false;
		const bot = this.deps.bot();
		const found = await bot.channels.messages(entry.thread.id, MAX_READ);
		if (found.length >= MAX_READ || found.some((m) => m.author?.bot !== true)) return false;
		await bot.threads.delete(entry.thread.id);
		this.index(forum).entries.delete(key);
		return true;
	}

	/** Keep the oldest post that carries `key` and delete the others. Returns how many were deleted. */
	async dedupe(channel: string, key: string, opts: { refresh?: boolean } = {}): Promise<number> {
		const forum = await this.forum(channel);
		// The copy is read once per instance, so a post another instance made after that is not in it. A caller that has
		// just made a post reads again, or two deliveries that raced would each keep their own.
		if (opts.refresh) this.forums.delete(forum.id);
		const entry = (await this.all(forum)).entries.get(key);
		if (!entry) return 0;
		const bot = this.deps.bot();
		let deleted = 0;
		while (entry.duplicates.length > 0) {
			// A duplicate another instance deleted a moment ago is a 404, which `threads.delete` counts as done.
			await bot.threads.delete(entry.duplicates[0]!.id);
			entry.duplicates.shift(); // only once it is gone, so a failed run is retried
			deleted++;
		}
		return deleted;
	}
}
