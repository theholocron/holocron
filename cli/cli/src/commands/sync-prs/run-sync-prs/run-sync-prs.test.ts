import { describe, expect, it, vi } from "vitest";

const confirmPrompt = vi.hoisted(() => vi.fn());
vi.mock("@inquirer/prompts", async (importOriginal) => ({
	...(await importOriginal<typeof import("@inquirer/prompts")>()),
	confirm: confirmPrompt,
}));
const resolveRequiredChecks = vi.hoisted(() => vi.fn());
vi.mock("../../../required-checks/index.js", async (importOriginal) => ({
	...(await importOriginal<typeof import("../../../required-checks/index.js")>()),
	resolveRequiredChecks,
}));

import type { LoadedConfig } from "../../../config/index.js";
import type {
	DiscussionPost,
	Notifications,
	NotificationsLayout,
	NotificationsPrsFeed,
	PluginLoader,
	Source,
} from "../../../plugin/index.js";
import { ProviderApiError } from "../../../plugin/index.js";
import { type PullRequestState, renderPullRequest } from "../../../pull-request-post/index.js";
import { runSyncPrs } from "./run-sync-prs.js";

const NOW = new Date("2026-12-01T12:00:00Z");
const REPO = "theholocron/holocron";
const OTHER = "theholocron/other";
const LAYOUT: NotificationsLayout = {
	categories: [{ name: "DEV", channels: [{ name: "prs", kind: "forum", feeds: { prs: true } }] }],
};
const layoutWith = (prs: NotificationsPrsFeed): NotificationsLayout => ({
	categories: [{ name: "DEV", channels: [{ name: "prs", kind: "forum", feeds: { prs } }] }],
});

const state = (number: number, over: Partial<PullRequestState> = {}): PullRequestState => ({
	repo: REPO,
	number,
	title: `Change ${number}`,
	body: "",
	url: `https://github.com/${REPO}/pull/${number}`,
	author: "luke",
	authorIsBot: false,
	draft: false,
	merged: false,
	closed: false,
	createdAt: "2026-11-30T12:00:00Z",
	base: "alpha",
	requestedReviewers: [],
	review: "none",
	ci: "pending",
	mergeable: "clean",
	...over,
});

/** The post and its messages exactly as the feed would have left them for `s`. */
function inStep(s: PullRequestState, over: Partial<DiscussionPost> = {}) {
	const rendered = renderPullRequest(s, NOW);
	const key = `${s.repo}#${s.number}`;
	const post: DiscussionPost = {
		url: `https://discord.com/channels/1/${s.number}`,
		key,
		title: rendered.title,
		state: rendered.tag,
		...(s.closed ? { closed: true } : {}),
		...over,
	};
	return { post, messages: [`ci line\n-# ci: x`, `${rendered.body}\n\n-# sync: ${key} | ${rendered.tag}`] };
}

interface Opts {
	open?: number[];
	states?: Record<number, PullRequestState | undefined>;
	posts?: DiscussionPost[];
	messages?: Record<string, string[]>;
	layout?: NotificationsLayout;
	notifications?: Partial<Notifications> | null;
	source?: Partial<Source> | null;
	noNotifications?: boolean;
}

function fakes(opts: Opts = {}) {
	const notifications = {
		key: "notifications",
		providerName: "discord",
		send: async () => {},
		layout: opts.layout ?? LAYOUT,
		listDiscussions: vi.fn(async () => opts.posts ?? []),
		readDiscussionMessages: vi.fn(async (_c: string, key: string) => opts.messages?.[key] ?? []),
		ensureDiscussion: vi.fn(async () => ({ post: { url: "u" }, created: true })),
		readDiscussion: vi.fn(async () => undefined),
		updateDiscussion: vi.fn(async () => {}),
		deleteDiscussion: vi.fn(async () => true),
		...opts.notifications,
	} as unknown as Notifications;
	const source = {
		key: "source",
		providerName: "github",
		listPullRequests: vi.fn(async () => (opts.open ?? []).map((number) => ({ number }))),
		readPullRequestState: vi.fn(async (number: number) =>
			opts.states && number in opts.states ? opts.states[number] : state(number)
		),
		...opts.source,
	} as unknown as Source;
	const loader = {
		load: async () => {},
		loadFailures: () => [],
		loadedKeys: () => ["notifications", "source"],
		has: (key: string) =>
			key === "source" ? opts.source !== null : key === "notifications" && !opts.noNotifications,
		get: (key: string) => (key === "source" ? source : [notifications]),
	} as unknown as PluginLoader;
	return { notifications, source, loader };
}

const loaded = { resolved: { name: "holocron" }, filepath: "/x/holocron.config.ts" } as unknown as LoadedConfig;
function run(f: ReturnType<typeof fakes>, over: Partial<Parameters<typeof runSyncPrs>[0]> = {}) {
	const lines: string[] = [];
	const promise = runSyncPrs({
		loaded,
		context: { repoRoot: "/repo", org: "theholocron" },
		loader: f.loader,
		yes: true,
		print: (l) => lines.push(l),
		now: NOW,
		...over,
	});
	return { promise, lines, text: () => lines.join("\n") };
}

describe("runSyncPrs", () => {
	it("sets a changed tag back and says so", async () => {
		const s = state(1);
		const { post, messages } = inStep(s, { state: "ready" });
		const f = fakes({ open: [1], posts: [post], messages: { [post.key!]: messages } });
		const r = run(f);
		const { status, counts } = await r.promise;
		expect(status).toBe("ok");
		expect(counts).toMatchObject({ updated: 1, unchanged: 0, failed: 0 });
		expect(f.notifications.updateDiscussion).toHaveBeenCalledWith("prs", `${REPO}#1`, { state: "in review" });
		expect(r.text()).toContain("tag set back to `in review` (was `ready`)");
	});

	it("fixes the title, and the first message, and nothing else", async () => {
		const s = state(1);
		const { post } = inStep(s, { title: "old title" });
		const stale = `by luke into \`alpha\`\n\n-# sync: ${post.key} | in review`;
		const f = fakes({ open: [1], posts: [post], messages: { [post.key!]: [stale] } });
		const r = run(f);
		await r.promise;
		const call = vi.mocked(f.notifications.updateDiscussion!).mock.calls[0]!;
		expect(call[2]).toEqual({ title: renderPullRequest(s, NOW).title, body: renderPullRequest(s, NOW).body });
		expect(r.text()).toContain("title updated; first message updated");
	});

	it("changes nothing on a second run, whatever the age in the summary says", async () => {
		const s = state(1);
		const { post, messages } = inStep(s);
		const later = [messages[0]!, messages[1]!.replace("opened 1 day ago", "opened 3 hours ago")];
		const f = fakes({ open: [1], posts: [post], messages: { [post.key!]: later } });
		const { counts } = await run(f).promise;
		expect(counts).toMatchObject({ updated: 0, unchanged: 1 });
		expect(f.notifications.updateDiscussion).not.toHaveBeenCalled();
	});

	it("leaves the text alone when the first message is not among the messages read, and when it was cut to fit", async () => {
		const s = state(1);
		const { post } = inStep(s);
		const none = fakes({ open: [1], posts: [post], messages: { [post.key!]: ["only a ci line"] } });
		expect((await run(none).promise).counts).toMatchObject({ unchanged: 1 });
		const full = renderPullRequest(s, NOW).body;
		const cut = `${full.slice(0, 40)}…\n\n-# sync: ${post.key} | in review`;
		const f = fakes({ open: [1], posts: [post], messages: { [post.key!]: [cut] } });
		expect((await run(f).promise).counts).toMatchObject({ unchanged: 1 });
		const longer = `${full}\nmore\n\n-# sync: ${post.key} | in review`;
		const g = fakes({ open: [1], posts: [post], messages: { [post.key!]: [longer] } });
		expect((await run(g).promise).counts).toMatchObject({ updated: 1 });
	});

	it("archives the post of a merged pull request and opens the post of an open one again", async () => {
		const merged = state(2, { merged: true, closed: true, closedAt: "2026-11-30T00:00:00Z" });
		const a = inStep(merged);
		const old = { ...a.post, state: "in review", closed: undefined };
		delete old.closed;
		const open = state(1);
		const b = inStep(open, { closed: true });
		const f = fakes({
			open: [1],
			posts: [old, b.post],
			messages: { [old.key!]: a.messages, [b.post.key!]: b.messages },
			states: { 2: merged },
		});
		const r = run(f);
		const { counts } = await r.promise;
		expect(counts).toMatchObject({ updated: 2 });
		expect(f.notifications.updateDiscussion).toHaveBeenCalledWith("prs", `${REPO}#2`, {
			state: "merged",
			closed: true,
		});
		expect(f.notifications.updateDiscussion).toHaveBeenCalledWith("prs", `${REPO}#1`, { closed: false });
		expect(r.text()).toContain("archived and locked");
		expect(r.text()).toContain("opened again");
	});

	it("sets a tag where the post carries none", async () => {
		const s = state(1);
		const { post, messages } = inStep(s);
		const bare = { ...post };
		delete bare.state;
		const f = fakes({ open: [1], posts: [bare], messages: { [post.key!]: messages } });
		const r = run(f);
		await r.promise;
		expect(r.text()).toContain("tag set to `in review`");
	});

	it("reads no pull request for a post already archived with its final tag, unless retainDays is set", async () => {
		const done = inStep(state(2, { merged: true, closed: true }));
		const f = fakes({ posts: [done.post], messages: { [done.post.key!]: done.messages } });
		const { counts } = await run(f).promise;
		expect(counts).toMatchObject({ unchanged: 1 });
		expect(f.source.readPullRequestState).not.toHaveBeenCalled();
		const g = fakes({
			layout: layoutWith({ retainDays: 30 }),
			posts: [done.post],
			messages: { [done.post.key!]: done.messages },
			states: { 2: state(2, { merged: true, closed: true, closedAt: "2026-11-25T00:00:00Z" }) },
		});
		await run(g).promise;
		expect(g.source.readPullRequestState).toHaveBeenCalledTimes(1);
		expect(g.notifications.deleteDiscussion).not.toHaveBeenCalled();
	});

	it("treats a post archived as closed, like one archived as merged, as final", async () => {
		const done = inStep(state(2, { closed: true }));
		const f = fakes({ posts: [done.post] });
		expect((await run(f).promise).counts).toMatchObject({ unchanged: 1 });
		expect(f.source.readPullRequestState).not.toHaveBeenCalled();
	});

	it("exits as a failure on a dry run when a pull request could not be read", async () => {
		const f = fakes({
			open: [1],
			posts: [inStep(state(1)).post],
			source: { readPullRequestState: vi.fn(async () => Promise.reject(new Error("boom"))) },
		});
		const r = run(f, { context: { repoRoot: "/repo", org: "theholocron", dryRun: true } });
		expect((await r.promise).status).toBe("fail");
	});

	it("deletes a closed pull request's post past retainDays, never an open one's or one within the window", async () => {
		const old = state(2, { closed: true, merged: true, closedAt: "2026-10-01T00:00:00Z" });
		const recent = state(3, { closed: true, closedAt: "2026-11-30T00:00:00Z" });
		const a = inStep(old);
		const b = inStep(recent);
		const c = inStep(state(1));
		const f = fakes({
			layout: layoutWith({ retainDays: 30 }),
			open: [1],
			posts: [a.post, b.post, c.post],
			messages: { [b.post.key!]: b.messages, [c.post.key!]: c.messages },
			states: { 2: old, 3: recent },
		});
		const r = run(f);
		const { counts } = await r.promise;
		expect(counts).toMatchObject({ deleted: 1, unchanged: 2, updated: 0 });
		expect(f.notifications.deleteDiscussion).toHaveBeenCalledTimes(1);
		expect(f.notifications.deleteDiscussion).toHaveBeenCalledWith("prs", `${REPO}#2`);
		expect(r.text()).toContain("deleted (closed more than 30 day(s) ago)");
	});

	it("keeps a post a person has written in, and reports it", async () => {
		const old = state(2, { closed: true, closedAt: "2026-10-01T00:00:00Z" });
		const a = inStep(old);
		const f = fakes({
			layout: layoutWith({ retainDays: 30 }),
			posts: [a.post],
			states: { 2: old },
			notifications: { deleteDiscussion: vi.fn(async () => false) },
		});
		const r = run(f);
		const { counts } = await r.promise;
		expect(counts).toMatchObject({ deleted: 0, reported: 1 });
		expect(r.text()).toContain("kept past `retainDays`: a person has written in it");
		expect(f.notifications.updateDiscussion).not.toHaveBeenCalled();
	});

	it("deletes nothing without retainDays, however old the pull request closed", async () => {
		const old = state(2, { closed: true, closedAt: "2020-01-01T00:00:00Z" });
		const a = inStep(old, { state: "draft", closed: undefined });
		const f = fakes({ posts: [a.post], messages: { [a.post.key!]: a.messages }, states: { 2: old } });
		await run(f).promise;
		expect(f.notifications.deleteDiscussion).not.toHaveBeenCalled();
	});

	it("reports a duplicate, a gone pull request and an open one with no post, and changes none of them", async () => {
		const dup = { ...inStep(state(1)).post, duplicates: 2 };
		const orphan = inStep(state(9), { state: "draft" }).post;
		const f = fakes({
			open: [1, 3],
			posts: [dup, orphan],
			states: { 9: undefined },
			messages: { [dup.key!]: inStep(state(1)).messages },
		});
		const r = run(f);
		const { status, counts } = await r.promise;
		expect(status).toBe("ok");
		expect(counts).toMatchObject({ reported: 3, updated: 0 });
		expect(r.text()).toContain("2 more post(s) carry this key");
		expect(r.text()).toMatch(/#9\s+its pull request was not found/);
		expect(r.text()).toMatch(/#3\s+has no post yet/);
		expect(f.notifications.updateDiscussion).not.toHaveBeenCalled();
	});

	it("ignores a key that is no pull request and an excluded author", async () => {
		const odd = { url: "u", key: `${REPO}#abc`, state: "draft" };
		const mine = inStep(state(1), { state: "draft" }).post;
		const f = fakes({
			layout: layoutWith({ exclude: { authors: ["LUKE"] } }),
			open: [1],
			posts: [odd, mine],
		});
		const { counts } = await run(f).promise;
		expect(counts).toMatchObject({ updated: 0, unchanged: 0, reported: 0 });
		expect(f.source.readPullRequestState).toHaveBeenCalledTimes(1);
		expect(f.notifications.updateDiscussion).not.toHaveBeenCalled();
	});

	it("skips the run when feeds.prs.exclude leaves every repository out", async () => {
		const f = fakes({ layout: layoutWith({ exclude: { repos: [REPO] } }) });
		const r = run(f);
		expect(await r.promise).toMatchObject({ status: "skip", reason: expect.stringContaining("every repository") });
		expect(f.source.listPullRequests).not.toHaveBeenCalled();
	});

	it("keeps the posts of other repositories in step too, this repository first, and says their CI is the aggregate's", async () => {
		const a = state(1, { repo: OTHER });
		const b = state(2);
		const pa = inStep(a, { state: "ready" });
		const pb = inStep(b, { state: "ready" });
		resolveRequiredChecks.mockResolvedValue({
			required: { expected: ["typecheck"], statuses: [] },
			from: "config",
		});
		const f = fakes({
			posts: [pa.post, pb.post],
			messages: { [pa.post.key!]: pa.messages, [pb.post.key!]: pb.messages },
			source: {
				listPullRequests: vi.fn(async (_s: string, repo?: string) => [{ number: repo === OTHER ? 1 : 2 }]),
				readPullRequestState: vi.fn(async (n: number, repo?: string) => state(n, { repo })),
			} as unknown as Partial<Source>,
		});
		const r = run(f, {
			loaded: { resolved: { name: "holocron", ci: { aggregate: "none" } } } as unknown as LoadedConfig,
		});
		const { counts } = await r.promise;
		expect(counts).toMatchObject({ updated: 2, failed: 0 });
		expect(vi.mocked(f.source.listPullRequests!).mock.calls.map((c) => c[1])).toEqual([REPO, OTHER]);
		expect(f.source.readPullRequestState).toHaveBeenCalledWith(2, REPO, { expected: ["typecheck"], statuses: [] });
		expect(f.source.readPullRequestState).toHaveBeenCalledWith(1, OTHER, undefined);
		expect(f.notifications.updateDiscussion).toHaveBeenCalledWith("prs", `${OTHER}#1`, { state: "in review" });
		expect(r.text()).toMatch(/theholocron\/other\s+its required checks are not read/);
	});

	it("leaves out an excluded repository's posts but keeps judging the others", async () => {
		const pa = inStep(state(1, { repo: OTHER }), { state: "ready" });
		const pb = inStep(state(2, { repo: "theholocron/skipped" }), { state: "ready" });
		const f = fakes({
			layout: layoutWith({ exclude: { repos: [REPO, "theholocron/skipped"] } }),
			posts: [pa.post, pb.post],
			messages: { [pa.post.key!]: pa.messages },
			source: {
				listPullRequests: vi.fn(async () => [{ number: 1 }]),
				readPullRequestState: vi.fn(async (n: number, repo?: string) => state(n, { repo })),
			} as unknown as Partial<Source>,
		});
		await run(f).promise;
		expect(vi.mocked(f.source.listPullRequests!).mock.calls.map((c) => c[1])).toEqual([OTHER]);
	});

	it("takes only the repositories --repo names, even one with no posts, and says nothing of one with nothing", async () => {
		const pa = inStep(state(1, { repo: OTHER }), { state: "ready" });
		const pb = inStep(state(2), { state: "ready" });
		const f = fakes({
			posts: [pa.post, pb.post],
			source: { listPullRequests: vi.fn(async () => []) } as unknown as Partial<Source>,
		});
		const r = run(f, { repos: ["theholocron/empty", OTHER] });
		await r.promise;
		expect(vi.mocked(f.source.listPullRequests!).mock.calls.map((c) => c[1])).toEqual(["theholocron/empty", OTHER]);
		expect(r.text()).not.toContain("theholocron/empty  ");
		expect(f.source.readPullRequestState).toHaveBeenCalledTimes(1);
	});

	it("skips a repository whose pull requests cannot be read with one row, and goes on with the rest", async () => {
		const posts = [1, 2, 3].map((n) => inStep(state(n, { repo: OTHER }), { state: "ready" }).post);
		const mine = inStep(state(4), { state: "ready" });
		const f = fakes({
			posts: [...posts, mine.post],
			messages: { [mine.post.key!]: mine.messages },
			source: {
				listPullRequests: vi.fn(async (_s: string, repo?: string) => {
					if (repo === OTHER) throw new ProviderApiError("Not Found", 404, "{}");
					return [{ number: 4 }];
				}),
			} as unknown as Partial<Source>,
		});
		const r = run(f);
		const { status, counts } = await r.promise;
		expect(status).toBe("ok");
		expect(counts).toMatchObject({ updated: 1, skipped: 1, failed: 0 });
		expect(r.lines.filter((l) => l.includes(OTHER) && l.includes("cannot be read with this token"))).toHaveLength(
			1
		);
		expect(r.text()).toContain("repositories skipped 1");
		const forbidden = fakes({
			posts,
			source: {
				listPullRequests: vi.fn(async () => Promise.reject(new ProviderApiError("Forbidden", 403, "{}"))),
			} as unknown as Partial<Source>,
		});
		expect((await run(forbidden).promise).counts).toMatchObject({ skipped: 2 });
	});

	it("fails a repository whose pull requests error otherwise, and goes on", async () => {
		const f = fakes({
			posts: [inStep(state(1, { repo: OTHER })).post],
			source: {
				listPullRequests: vi.fn(async (_s: string, repo?: string) => {
					if (repo === OTHER) throw new Error("boom");
					return [];
				}),
			} as unknown as Partial<Source>,
		});
		const r = run(f);
		const { status, counts } = await r.promise;
		expect(status).toBe("fail");
		expect(counts).toMatchObject({ failed: 1, skipped: 0 });
		expect(r.text()).toContain("reading its pull requests: boom");
	});

	it("stops listing at a rate limit and counts the posts of the repositories not reached", async () => {
		const limit = new ProviderApiError("Too Many Requests", 429, "{}");
		const f = fakes({
			posts: [inStep(state(1, { repo: OTHER })).post, inStep(state(2, { repo: "theholocron/zed" })).post],
			source: {
				listPullRequests: vi.fn(async (_s: string, repo?: string) => {
					if (repo === OTHER) throw limit;
					return [];
				}),
			} as unknown as Partial<Source>,
		});
		const { counts } = await run(f).promise;
		expect(counts).toMatchObject({ left: 2, failed: 0 });
		expect(f.source.listPullRequests).toHaveBeenCalledTimes(2);
	});

	it("uses the required checks when the repo posts no aggregate", async () => {
		resolveRequiredChecks.mockResolvedValue({
			required: { expected: ["typecheck"], statuses: [] },
			from: "config",
		});
		const f = fakes({ open: [1], posts: [inStep(state(1)).post] });
		await run(f, {
			loaded: { resolved: { name: "holocron", ci: { aggregate: "none" } } } as unknown as LoadedConfig,
		}).promise;
		expect(f.source.readPullRequestState).toHaveBeenCalledWith(1, REPO, { expected: ["typecheck"], statuses: [] });
		resolveRequiredChecks.mockRejectedValue(new Error("no ruleset"));
		const g = fakes();
		const r = run(g, {
			loaded: { resolved: { name: "holocron", ci: { aggregate: "none" } } } as unknown as LoadedConfig,
		});
		expect((await r.promise).status).toBe("fail");
		expect(r.text()).toContain("reading the pull requests and #prs: no ruleset");
	});

	it("takes the repository from the context when it names one", async () => {
		const f = fakes({ open: [1] });
		await run(f, { context: { repoRoot: "/repo", repo: "acme/widgets" } }).promise;
		expect(f.source.listPullRequests).toHaveBeenCalledWith("open", "acme/widgets");
	});

	it("writes nothing on a dry run and says what it would do", async () => {
		const { post, messages } = inStep(state(1), { state: "ready" });
		const f = fakes({ open: [1], posts: [post], messages: { [post.key!]: messages } });
		const r = run(f, { context: { repoRoot: "/repo", org: "theholocron", dryRun: true }, yes: false });
		expect((await r.promise).status).toBe("ok");
		expect(r.text()).toContain("would be: tag set back to `in review` (was `ready`)");
		expect(f.notifications.updateDiscussion).not.toHaveBeenCalled();
	});

	it("asks first and stops on no; refuses without a terminal or --yes", async () => {
		const { post, messages } = inStep(state(1), { state: "ready" });
		const f = fakes({ open: [1], posts: [post], messages: { [post.key!]: messages } });
		const no = await run(f, { yes: false, interactive: true, confirm: async () => false }).promise;
		expect(no.status).toBe("cancelled");
		expect(f.notifications.updateDiscussion).not.toHaveBeenCalled();
		await expect(run(f, { yes: false, interactive: false }).promise).rejects.toThrow(/pass --yes/);
		const yes = await run(f, { yes: false, interactive: true, confirm: async () => true }).promise;
		expect(yes.status).toBe("ok");
		expect(f.notifications.updateDiscussion).toHaveBeenCalledTimes(1);
	});

	it("asks nothing when every post is in step, and prints to the console and asks with the real prompt by default", async () => {
		const { post, messages } = inStep(state(1));
		const f = fakes({ open: [1], posts: [post], messages: { [post.key!]: messages } });
		expect((await run(f, { yes: false }).promise).status).toBe("ok");
		const log = vi.spyOn(console, "log").mockImplementation(() => {});
		const g = fakes({ open: [1], posts: [{ ...post, state: "ready" }], messages: { [post.key!]: messages } });
		const base = { loaded, context: { repoRoot: "/repo", org: "theholocron" }, loader: g.loader };
		await runSyncPrs({ ...base, yes: true });
		expect(log).toHaveBeenCalled();
		// No terminal in the test run, so without --yes the default check refuses before any question.
		await expect(runSyncPrs(base)).rejects.toThrow(/pass --yes/);
		confirmPrompt.mockResolvedValue(false);
		expect((await runSyncPrs({ ...base, interactive: true })).status).toBe("cancelled");
		expect(confirmPrompt).toHaveBeenCalled();
		log.mockRestore();
	});

	it("stops cleanly when a write is rate limited and counts what is left", async () => {
		const limit = new ProviderApiError("Too Many Requests", 429, '{"retry_after": 2}');
		const a = inStep(state(1), { state: "ready" });
		const b = inStep(state(2), { state: "ready" });
		const f = fakes({
			open: [1, 2],
			posts: [a.post, b.post],
			messages: { [a.post.key!]: a.messages, [b.post.key!]: b.messages },
			notifications: { updateDiscussion: vi.fn(async () => Promise.reject(limit)) },
		});
		const r = run(f);
		const { status, counts } = await r.promise;
		expect(status).toBe("ok");
		expect(counts).toMatchObject({ updated: 0, left: 2, failed: 0 });
		expect(r.text()).toMatch(/rate limiting; 2 post\(s\) are left/);
	});

	it("stops reading at a rate limit and leaves the pull requests after it", async () => {
		const limit = new ProviderApiError("Too Many Requests", 429, "{}");
		const numbers = [1, 2, 3, 4, 5, 6];
		const f = fakes({
			open: numbers,
			source: { readPullRequestState: vi.fn(async () => Promise.reject(limit)) },
		});
		const { counts } = await run(f).promise;
		expect(counts).toMatchObject({ left: 6, failed: 0 });
	});

	it("fails a post whose write is refused or whose pull request cannot be read, and goes on", async () => {
		const a = inStep(state(1), { state: "ready" });
		const b = inStep(state(2), { state: "ready" });
		const update = vi
			.fn()
			.mockRejectedValueOnce(new ProviderApiError("Forbidden", 403, "Missing Access"))
			.mockResolvedValueOnce(undefined);
		const f = fakes({
			open: [1, 2, 3],
			posts: [a.post, b.post, inStep(state(3)).post],
			messages: { [a.post.key!]: a.messages, [b.post.key!]: b.messages },
			notifications: { updateDiscussion: update },
			source: {
				readPullRequestState: vi.fn(async (n: number) => {
					if (n === 3) throw new Error("boom");
					return state(n);
				}),
			},
		});
		const r = run(f);
		const { status, counts } = await r.promise;
		expect(status).toBe("fail");
		expect(counts).toMatchObject({ updated: 1, failed: 2 });
		expect(r.text()).toContain("reading it: boom");
	});

	it("fails when the posts or the pull requests cannot be listed", async () => {
		const f = fakes({
			notifications: { listDiscussions: vi.fn(async () => Promise.reject(new Error("no forum"))) },
		});
		const r = run(f);
		expect((await r.promise).status).toBe("fail");
		expect(r.text()).toContain("reading the pull requests and #prs: no forum");
	});

	it("is skipped or failed, with the reason, when it is not set up", async () => {
		const none = run(fakes({ noNotifications: true }));
		expect((await none.promise).status).toBe("skip");
		const cannot = run(fakes({ notifications: { listDiscussions: undefined } }));
		expect(await cannot.promise).toMatchObject({ status: "fail", reason: expect.stringContaining("cannot list") });
		const noRead = run(fakes({ notifications: { readDiscussionMessages: undefined } }));
		expect((await noRead.promise).status).toBe("fail");
		const noForum = run(fakes({ layout: { categories: [{ name: "X", channels: [{ name: "a" }] }] } }));
		expect((await noForum.promise).status).toBe("skip");
		const noChannels = run(fakes({ layout: { categories: [{ name: "X" }] } }));
		expect((await noChannels.promise).status).toBe("skip");
		const noCategories = run(fakes({ layout: {} }));
		expect((await noCategories.promise).status).toBe("skip");
		const two = run(
			fakes({
				layout: {
					categories: [
						{
							name: "DEV",
							channels: [
								{ name: "a", kind: "forum", feeds: { prs: true } },
								{ name: "b", kind: "forum", feeds: { prs: true } },
							],
						},
					],
				},
			})
		);
		expect(await two.promise).toMatchObject({ status: "fail", reason: expect.stringContaining("several forums") });
		const noDelete = run(
			fakes({ layout: layoutWith({ retainDays: 3 }), notifications: { deleteDiscussion: undefined } })
		);
		expect(await noDelete.promise).toMatchObject({
			status: "fail",
			reason: expect.stringContaining("cannot delete"),
		});
		const noSource = run(fakes({ source: null }));
		expect(await noSource.promise).toMatchObject({ status: "skip" });
		const weak = run(fakes({ source: { readPullRequestState: undefined } }));
		expect(await weak.promise).toMatchObject({ status: "fail", reason: expect.stringContaining("cannot read") });
		const weakList = run(fakes({ source: { listPullRequests: undefined } }));
		expect((await weakList.promise).status).toBe("fail");
		const anon = run(fakes(), { context: { repoRoot: "/repo" } });
		expect(await anon.promise).toMatchObject({
			status: "fail",
			reason: expect.stringContaining("which repository"),
		});
		const nameless = run(fakes(), { loaded: { resolved: {} } as unknown as LoadedConfig });
		expect((await nameless.promise).status).toBe("fail");
	});
});
