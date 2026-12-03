/**
 * `holocron sync releases` -- announce a release in the `releases` channel (SPEC-0119 part 2, #2777).
 *
 * The public packages whose version differs between `--from` and `--to` are posted as one message, with a thread on it
 * holding one line per package. The message ends with a marker carrying the release id, so a rerun finds it, starts a
 * thread only when it has none, and posts only the lines the thread lacks: it never posts a second message. Nothing
 * published is a success that posts nothing. It writes, so it asks first; `--yes` skips the question and, without a
 * terminal, a run with neither `--yes` nor `--dry-run` refuses.
 */

import { confirm } from "@inquirer/prompts";
import { describeError, NonInteractiveError, statusRow } from "@theholocron/kyber/ui";
import { errorMessage } from "@theholocron/misc-utils";

import {
	assertPluginsResolvable,
	type Notifications,
	type NotificationsPostedMessage,
	PluginLoader,
} from "../../../plugin/index.js";
import { notificationProviders, pickProvider } from "../../notifications-channel-add/index.js";
import { releaseChanges } from "../release-changes/index.js";
import { releaseMarker } from "../release-marker/index.js";
import { releasedPackages } from "../released-packages/index.js";
import { renderRelease } from "../render-release/index.js";
import type { RunSyncReleasesInput, SyncReleasesReport } from "./run-sync-releases.type.js";

const DEFAULT_CHANNEL = "releases";

const canThread = (p: Notifications): boolean =>
	typeof p.sendWithId === "function" &&
	typeof p.findMessage === "function" &&
	typeof p.startThread === "function" &&
	typeof p.postToThread === "function" &&
	typeof p.readThread === "function";

export async function runSyncReleases(input: RunSyncReleasesInput): Promise<SyncReleasesReport> {
	const print = input.print ?? ((line: string) => console.log(line));
	const row = (status: "ok" | "skip" | "fail", ...parts: string[]) =>
		print(statusRow(status, ["sync releases", ...parts]));
	const stop = (status: "fail" | "skip", reason: string): SyncReleasesReport => {
		row(status, reason);
		return { status, reason };
	};
	const channel = input.channel ?? DEFAULT_CHANNEL;
	const dryRun = Boolean(input.context.dryRun);

	let packages;
	try {
		packages = releasedPackages(input.context.repoRoot, input.from || undefined, input.to);
	} catch (err) {
		return stop("fail", errorMessage(err));
	}
	if (packages.length === 0) {
		row("ok", "no public package changed version, nothing to announce");
		return { status: "ok", packages };
	}

	const repo =
		input.context.repo ??
		(input.context.org && input.loaded.resolved.name
			? `${input.context.org}/${input.loaded.resolved.name}`
			: undefined);
	const id = input.tag || `${(input.from || "start").slice(0, 7)}..${input.to.slice(0, 7)}`;
	const rendered = renderRelease({
		id,
		...(input.tag ? { tag: input.tag } : {}),
		...(repo ? { repo } : {}),
		packages,
		changes: releaseChanges(input.context.repoRoot, input.from || undefined, input.to),
	});
	const marker = releaseMarker(id);

	if (dryRun) {
		print(`Would post to #${channel}:`);
		for (const line of rendered.message.split("\n")) print(`  ${line}`);
		print(`Would start the thread "${rendered.threadName}" with:`);
		for (const line of rendered.lines) print(`  ${line}`);
		row("skip", `dry run, nothing posted; ${packages.length} package(s)`);
		return { status: "ok", packages };
	}

	/* v8 ignore next -- the real loader is only built outside tests, which always inject one */
	const loader = input.loader ?? new PluginLoader(input.loaded.resolved, input.context);
	await loader.load();
	assertPluginsResolvable(loader, "sync releases");

	let notifications: Notifications;
	try {
		notifications = pickProvider(notificationProviders(loader), input.provider, canThread, {
			infinitive: "start a thread on a message",
			gerund: "threading",
		});
	} catch (err) {
		return stop("fail", `the notifications provider cannot start a thread: ${errorMessage(err)}`);
	}

	const posted = { message: false, thread: false, lines: 0 };
	try {
		// Read first: what exists decides what is missing, and nothing is written until it is asked.
		let message: NotificationsPostedMessage | undefined = await notifications.findMessage!(channel, marker);
		const existing = message?.threadId ? await notifications.readThread!(message.threadId) : [];
		const have = new Set(existing.flatMap((text) => text.split("\n").map((l) => l.trim())));
		const missing = rendered.lines.filter((l) => !have.has(l));
		if (message?.threadId && missing.length === 0) {
			row("ok", id, "already announced, in step");
			return { status: "ok", packages, posted };
		}

		if (!input.yes) {
			const interactive = input.interactive ?? Boolean(process.stdin.isTTY);
			if (!interactive) {
				throw new NonInteractiveError(
					`\`sync releases\` posts to #${channel}; pass --yes to run it without asking, or --dry-run to look`
				);
			}
			const proceed = await (input.confirm ?? ((q) => confirm({ message: q, default: false })))(
				`Announce ${id} (${packages.length} package(s)) in #${channel}?`
			);
			if (!proceed) {
				row("skip", "cancelled; nothing was changed");
				return { status: "cancelled", packages, posted };
			}
		}

		if (!message) {
			message = await notifications.sendWithId!(channel, rendered.message, { suppressEmbeds: false });
			posted.message = true;
			row("ok", id, `posted to #${channel}`);
		}
		let threadId = message.threadId;
		if (!threadId) {
			threadId = (await notifications.startThread!(message, rendered.threadName)).id;
			posted.thread = true;
			row("ok", id, `started the thread "${rendered.threadName}"`);
		}
		// `missing` is never empty here: a thread that held every line returned above, and a thread just started is empty.
		await notifications.postToThread!(threadId, missing);
		posted.lines = missing.length;
		row("ok", id, `${missing.length} package line(s) posted`);
		return { status: "ok", packages, posted };
	} catch (err) {
		if (err instanceof NonInteractiveError) throw err;
		row("fail", id, describeError(err));
		return { status: "fail", packages, posted, reason: errorMessage(err) };
	}
}
