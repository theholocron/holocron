/**
 * `holocron sync prs` -- keep the pull request forum's posts in step with GitHub, for every repository that has posts
 * in it (spec `tech-discord-notifications-v2`, step 3, #2853). The repositories are this one and every one a post's
 * key names (`--repo` narrows them); a repository whose pull requests cannot be read is one skipped row.
 *
 * Sentinel's feed writes a post on each webhook delivery; a missed delivery, an outage or a hand-changed tag leaves a
 * post wrong until the next event. This reads the repository's open pull requests, each as `Source.readPullRequestState`
 * gives it, and the forum's posts, and puts each post's tag, title and first message right through the same
 * `renderPullRequest()` the feed uses, and archives the post of a pull request that is closed or merged. Discord does
 * not set a pull request's state: a tag a person changed is set back, and the row says so. A post whose pull request is
 * gone and a key with several posts are reported and left alone; a missing post is left to the feed. When
 * `feeds.prs.retainDays` is set, the post of a pull request closed longer ago than that is deleted, unless a person
 * wrote in it. The messages the feed appends (CI and lifecycle lines) are never touched. It reads state, so a second run
 * changes nothing. A rate limit (429) stops the run and the next one continues. It writes, so it asks first; `--yes`
 * skips the question and, without a terminal, a run with neither `--yes` nor `--dry-run` refuses.
 */

import { confirm } from "@inquirer/prompts";
import { aggregatePoster } from "@theholocron/astromech";
import { describeError, NonInteractiveError, statusRow } from "@theholocron/kyber/ui";
import { errorMessage } from "@theholocron/misc-utils";

import {
	assertPluginsResolvable,
	type DiscussionPatch,
	type DiscussionPost,
	type Notifications,
	type NotificationsChannelLayout,
	PluginLoader,
	ProviderApiError,
	type PullRequest,
	type Source,
	type SourceRequiredChecks,
} from "../../../plugin/index.js";
import { parsePrKey, prKey, type PullRequestState, renderPullRequest } from "../../../pull-request-post/index.js";
import { resolveRequiredChecks } from "../../../required-checks/index.js";
import { firstMessageBody } from "../../first-message-body/index.js";
import { notificationProviders } from "../../notifications-channel-add/index.js";
import { planPullRequestPost } from "../../plan-pull-request-post/index.js";
import { pullRequestPostExpired } from "../../pull-request-post-expired/index.js";
import { rateLimitedFor } from "../../specs-sync/rate-limit.js";
import { pickDiscussionProvider } from "../../specs-sync/specs-sync.js";
import { mapInBatches } from "../map-in-batches/index.js";
import type { RunSyncPrsInput, SyncPrsCounts, SyncPrsReport } from "./run-sync-prs.type.js";

/** How many of a post's messages are read to find its first one (Discord's limit per read). */
const MESSAGES = 100;
/** How many pull requests are read from GitHub and Discord at once. */
const BATCH = 4;

/** What one post needs. */
interface Work {
	key: string;
	steps: string[];
	patch: DiscussionPatch;
	/** Delete the post (its pull request is past `retainDays`) instead of changing it. */
	remove?: boolean;
}

/** What looking at one pull request found. */
type Looked =
	| { kind: "work"; work: Work }
	| { kind: "same" }
	| { kind: "excluded" }
	| { kind: "gone"; key: string }
	| { kind: "no-post"; key: string }
	| { kind: "left" }
	| { kind: "fail"; key: string; reason: string };

/** The forum that carries the pull request feed, or why there is none. */
function feedOf(notifications: Notifications): { channel: NotificationsChannelLayout } | { problem: string } {
	const fed = (notifications.layout?.categories ?? []).flatMap((c) => c.channels ?? []).filter((c) => c.feeds?.prs);
	if (fed.length === 0) return { problem: "no forum in the layout has `feeds.prs`" };
	if (fed.length > 1) {
		return { problem: `several forums have \`feeds.prs\` (${fed.map((c) => `\`${c.name}\``).join(", ")})` };
	}
	return { channel: fed[0] };
}

export async function runSyncPrs(input: RunSyncPrsInput): Promise<SyncPrsReport> {
	const print = input.print ?? ((line: string) => console.log(line));
	const row = (status: "ok" | "skip" | "fail", ...parts: string[]) =>
		print(statusRow(status, ["sync prs", ...parts]));
	const stop = (status: "fail" | "skip", reason: string): SyncPrsReport => {
		row(status, reason);
		return { status, reason };
	};
	const now = input.now ?? new Date();
	const dryRun = Boolean(input.context.dryRun);

	/* v8 ignore next -- the real loader is only built outside tests, which always inject one */
	const loader = input.loader ?? new PluginLoader(input.loaded.resolved, input.context);
	await loader.load();
	assertPluginsResolvable(loader, "sync prs");

	let notifications: Notifications;
	try {
		notifications = pickDiscussionProvider(notificationProviders(loader), input.provider);
	} catch (err) {
		return stop("skip", errorMessage(err));
	}
	if (!notifications.listDiscussions || !notifications.readDiscussionMessages) {
		return stop("fail", `the \`${notifications.providerName}\` provider cannot list or read discussion posts`);
	}
	const feed = feedOf(notifications);
	if ("problem" in feed) return stop(feed.problem.startsWith("no forum") ? "skip" : "fail", feed.problem);
	const channel = feed.channel.name;
	const prsFeed = feed.channel.feeds!.prs;
	const retainDays = typeof prsFeed === "object" ? prsFeed.retainDays : undefined;
	const exclude = typeof prsFeed === "object" ? prsFeed.exclude : undefined;
	if (retainDays !== undefined && !notifications.deleteDiscussion) {
		return stop(
			"fail",
			`\`feeds.prs.retainDays\` is set but the \`${notifications.providerName}\` provider cannot delete a post`
		);
	}

	const source: Source | undefined = loader.has("source") ? loader.get("source") : undefined;
	if (!source) return stop("skip", "no `source` provider to read pull requests from");
	if (!source.listPullRequests || !source.readPullRequestState) {
		return stop("fail", `the \`${source.providerName}\` provider cannot read a pull request's state`);
	}
	const own =
		input.context.repo ??
		(input.context.org && input.loaded.resolved.name
			? `${input.context.org}/${input.loaded.resolved.name}`
			: undefined);
	if (!own)
		return stop("fail", "cannot tell which repository this is; run it from a checkout with a name and an org");
	const excludedRepos = new Set(exclude?.repos ?? []);
	const excludedAuthors = new Set((exclude?.authors ?? []).map((a) => a.toLowerCase()));

	const counts: SyncPrsCounts = { updated: 0, deleted: 0, unchanged: 0, reported: 0, failed: 0, left: 0, skipped: 0 };
	let posts: DiscussionPost[];
	let required: SourceRequiredChecks | undefined;
	try {
		// With no `ci / Required checks` aggregate, the pull request's "CI" is its required checks' verdict.
		if (aggregatePoster({ ci: input.loaded.resolved.ci }) === "none") {
			required = (await resolveRequiredChecks({ source, config: input.loaded.resolved })).required;
		}
		posts = await notifications.listDiscussions(channel);
	} catch (err) {
		return stop("fail", `reading the pull requests and #${channel}: ${describeError(err)}`);
	}

	// The posts by repository and number: this repository plus every one a post's key names, less the excluded ones and,
	// with `--repo`, those not named.
	const named = input.repos && input.repos.length > 0 ? new Set(input.repos) : undefined;
	const byRepo = new Map<string, Map<number, DiscussionPost>>();
	for (const repo of named ?? [own]) byRepo.set(repo, new Map());
	for (const post of posts) {
		const parsed = parsePrKey(post.key);
		if (!parsed || (named && !named.has(parsed.repo))) continue;
		const numbers = byRepo.get(parsed.repo) ?? new Map<number, DiscussionPost>();
		numbers.set(parsed.number, post);
		byRepo.set(parsed.repo, numbers);
	}
	for (const repo of excludedRepos) byRepo.delete(repo);
	if (byRepo.size === 0) return stop("skip", "`feeds.prs.exclude` leaves every repository out");
	const repos = [...byRepo.keys()].sort((a, b) => (a === own ? -1 : b === own ? 1 : a.localeCompare(b)));

	for (const mine of byRepo.values()) {
		for (const post of mine.values()) {
			if (post.duplicates) {
				counts.reported++;
				row(
					"skip",
					post.key!,
					`${post.duplicates} more post(s) carry this key; \`holocron cleanup posts\` removes them`
				);
			}
		}
	}

	// A post already archived with its final tag needs no read of its pull request, unless `retainDays` may delete it.
	const finished = (post: DiscussionPost) => post.closed && (post.state === "merged" || post.state === "closed");
	let limited = false;
	const targets: { repo: string; number: number; post: DiscussionPost | undefined }[] = [];
	for (const repo of repos) {
		const mine = byRepo.get(repo)!;
		if (limited) {
			counts.left += mine.size;
			continue;
		}
		let open: PullRequest[];
		try {
			open = await source.listPullRequests("open", repo);
		} catch (err) {
			// A rate limit is not about this repository: the rest are left for the next run.
			if (rateLimitedFor(err) !== undefined) {
				limited = true;
				counts.left += mine.size;
				continue;
			}
			// One row for the repository, not one for each of its posts; the other repositories go on.
			const unreadable = err instanceof ProviderApiError && (err.status === 404 || err.status === 403);
			counts.skipped += unreadable ? 1 : 0;
			counts.failed += unreadable ? 0 : 1;
			row(
				unreadable ? "skip" : "fail",
				repo,
				unreadable
					? `its pull requests cannot be read with this token (${describeError(err)}); its posts are left alone`
					: `reading its pull requests: ${describeError(err)}`
			);
			continue;
		}
		if (repo !== own && (open.length > 0 || mine.size > 0)) {
			row("skip", repo, "its required checks are not read; each pull request's CI is the aggregate check's");
		}
		const openNumbers = new Set(open.map((p) => p.number));
		for (const number of new Set([...openNumbers, ...mine.keys()])) {
			if (!openNumbers.has(number) && retainDays === undefined && finished(mine.get(number)!)) {
				counts.unchanged++;
			} else {
				targets.push({ repo, number, post: mine.get(number) });
			}
		}
	}

	const looked = await mapInBatches(targets, BATCH, async ({ repo, number, post }): Promise<Looked> => {
		const key = prKey(repo, number);
		if (limited) return { kind: "left" };
		try {
			const state: PullRequestState | undefined = await source.readPullRequestState!(
				number,
				repo,
				repo === own ? required : undefined
			);
			if (!state) return { kind: "gone", key };
			if (excludedAuthors.has(state.author.toLowerCase())) return { kind: "excluded" };
			if (!post) return { kind: "no-post", key };
			if (state.closed && pullRequestPostExpired(state.closedAt, retainDays, now)) {
				return {
					kind: "work",
					work: {
						key,
						steps: [`deleted (closed more than ${retainDays} day(s) ago)`],
						patch: {},
						remove: true,
					},
				};
			}
			const messages = await notifications.readDiscussionMessages!(channel, key, MESSAGES);
			const plan = planPullRequestPost({
				rendered: renderPullRequest(state, now),
				closed: state.closed,
				post,
				firstBody: firstMessageBody(messages, key),
			});
			return plan.steps.length === 0
				? { kind: "same" }
				: { kind: "work", work: { key, steps: plan.steps, patch: plan.patch } };
		} catch (err) {
			// A rate limit is not about this pull request: the rest are left for the next run.
			if (rateLimitedFor(err) !== undefined) {
				limited = true;
				return { kind: "left" };
			}
			return { kind: "fail", key, reason: describeError(err) };
		}
	});

	const work: Work[] = [];
	for (const item of looked) {
		if (item.kind === "work") work.push(item.work);
		else if (item.kind === "same") counts.unchanged++;
		else if (item.kind === "left") counts.left++;
		else if (item.kind === "gone") {
			counts.reported++;
			row("skip", item.key, "its pull request was not found; the post is left alone");
		} else if (item.kind === "no-post") {
			counts.reported++;
			row("skip", item.key, "has no post yet; the feed makes it on the pull request's next event");
		} else if (item.kind === "fail") {
			counts.failed++;
			row("fail", item.key, `reading it: ${item.reason}`);
		}
	}

	if (dryRun) {
		for (const w of work) row("skip", w.key, `would be: ${w.steps.join("; ")}`);
		row("skip", `dry run, nothing written; ${work.length} post(s) would change, ${counts.unchanged} in step`);
		return { status: counts.failed > 0 ? "fail" : "ok", counts };
	}

	if (work.length > 0 && !input.yes) {
		const interactive = input.interactive ?? Boolean(process.stdin.isTTY);
		if (!interactive) {
			throw new NonInteractiveError(
				`\`sync prs\` changes posts in #${channel}; pass --yes to run it without asking, or --dry-run to look`
			);
		}
		const proceed = await (input.confirm ?? ((message) => confirm({ message, default: false })))(
			`Change ${work.length} pull request post(s) in #${channel}?`
		);
		if (!proceed) {
			row("skip", "cancelled; nothing was changed");
			return { status: "cancelled", counts };
		}
	}

	for (const [index, w] of work.entries()) {
		try {
			if (w.remove) {
				if (await notifications.deleteDiscussion!(channel, w.key)) {
					counts.deleted++;
					row("ok", w.key, w.steps.join("; "));
				} else {
					// The provider keeps a post a person wrote in: that thread is theirs.
					counts.reported++;
					row("skip", w.key, "kept past `retainDays`: a person has written in it");
				}
			} else {
				await notifications.updateDiscussion!(channel, w.key, w.patch);
				counts.updated++;
				row("ok", w.key, w.steps.join("; "));
			}
		} catch (err) {
			// A rate limit is not about this post: stop, and the next run finds what this one did.
			if (rateLimitedFor(err) !== undefined) {
				counts.left += work.length - index;
				break;
			}
			counts.failed++;
			row("fail", w.key, describeError(err));
		}
	}
	if (counts.left > 0) {
		row("skip", `stopped: a service is rate limiting; ${counts.left} post(s) are left for the next run`);
	}

	row(
		counts.failed > 0 ? "fail" : "ok",
		`#${channel}: updated ${counts.updated}, deleted ${counts.deleted}, unchanged ${counts.unchanged}, reported ${counts.reported}, failed ${counts.failed}, left ${counts.left}${counts.skipped > 0 ? `, repositories skipped ${counts.skipped}` : ""}`
	);
	return { status: counts.failed > 0 ? "fail" : "ok", counts };
}
