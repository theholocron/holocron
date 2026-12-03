/**
 * `holocron cleanup embeds` — hide the link-preview cards under the messages already in a text channel.
 *
 * The posts in #alerts, #releases, #deploys and #sync are plain text with links, and the chat service drew a preview
 * card under each. New posts carry the suppress-embeds flag; this sets it on the messages that were already there, which
 * keeps the links and hides the cards. Which messages are touched is the provider's rule (`hideLinkPreviews`): only one
 * whose embeds are all link previews, never one carrying an embed a webhook or bot built on purpose. It reads every
 * channel first and says what it would edit, then asks (unless `--yes`; `--dry-run` stops after the reading), then edits.
 * Idempotent: a second run finds nothing. A channel that fails is reported and the rest are still done. It prints
 * channel names, counts and message ids, never a message's text, a URL or a token.
 */
import { confirm } from "@inquirer/prompts";
import {
	type CheckRow,
	NonInteractiveError,
	printCheckRows,
	printCheckSummary,
	summariseChecks,
} from "@theholocron/kyber/ui";
import { errorMessage } from "@theholocron/misc-utils";

import { getLogger } from "../../observability/logger/index.js";
import {
	assertPluginsResolvable,
	type HideLinkPreviewsResult,
	type Notifications,
	PluginLoader,
} from "../../plugin/index.js";
import { notificationProviders, pickProvider } from "../notifications-channel-add/index.js";
import type { CleanupEmbedsReport, RunCleanupEmbedsInput } from "./cleanup-embeds.type.js";

/** The text channels whose posts are plain text with links. */
const DEFAULT_CHANNELS = ["alerts", "releases", "deploys", "sync"];
const DEFAULT_LIMIT = 200;
const MAX_LIMIT = 1000;

/** The provider that can hide link previews on messages that are already posted. */
export function pickPreviewHider(providers: Notifications[], wanted?: string): Notifications {
	return pickProvider(providers, wanted, (p) => typeof p.hideLinkPreviews === "function", {
		infinitive: "hide link previews",
		gerund: "hiding link previews",
	});
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** What a channel's run found or did, as the row's one line. */
function describe(result: HideLinkPreviewsResult, verb: string): string {
	const parts = [
		`read ${plural(result.read, "message")}`,
		result.toHide === 0 ? "nothing to hide" : `${verb} ${plural(result.toHide, "message")}`,
	];
	if (result.skipped > 0) parts.push(`${result.skipped} left alone (an embed built on purpose)`);
	if (result.foreign) parts.push(`${result.foreign} left alone (a webhook this app did not make)`);
	if (result.gone) parts.push(`${result.gone} already gone`);
	return parts.join(", ");
}

/** Reads each channel, says what it would edit, asks, then hides the link previews; see the file header for the rules. */
export async function runCleanupEmbeds(input: RunCleanupEmbedsInput): Promise<CleanupEmbedsReport> {
	const print = input.print ?? ((line: string) => console.log(line));
	const logger = input.logger ?? getLogger();
	/* v8 ignore next -- the real loader is only built outside tests, which always inject one */
	const loader = input.loader ?? new PluginLoader(input.loaded.resolved, input.context);
	await loader.load();
	assertPluginsResolvable(loader, "cleanup embeds");
	const dryRun = input.context.dryRun ?? false;
	const report: CleanupEmbedsReport = { status: "ok", channels: [], hidden: 0 };

	const refuse = (message: string): CleanupEmbedsReport => {
		const rows: CheckRow[] = [
			{ id: "embeds", title: "cleanup embeds", status: "fail", detail: message, problems: [] },
		];
		printCheckRows(rows, print);
		printCheckSummary(summariseChecks(rows), print);
		logger.warn({ reason: message }, "cleanup embeds");
		return { ...report, status: "fail", message };
	};

	const limit = input.limit ?? DEFAULT_LIMIT;
	if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
		return refuse(`--limit must be a whole number from 1 to ${MAX_LIMIT}`);
	}
	let notifications: Notifications;
	try {
		notifications = pickPreviewHider(notificationProviders(loader), input.provider);
	} catch (err) {
		return refuse(errorMessage(err));
	}
	const channels = [
		...new Set((input.channels?.length ? input.channels : DEFAULT_CHANNELS).map((name) => name.replace(/^#/, ""))),
	];
	const hide = notifications.hideLinkPreviews!.bind(notifications);

	// First read every channel without editing, so the question can say how many messages it is about.
	const reads: Array<{ channel: string; result?: HideLinkPreviewsResult }> = [];
	const readRows: CheckRow[] = [];
	for (const channel of channels) {
		const row = { id: `embeds:${channel}`, title: `#${channel}`, problems: [] as string[] };
		try {
			const result = await hide({ channel, limit, dryRun: true });
			reads.push({ channel, result });
			const detail = describe(result, "would hide previews of");
			// A message the provider already knows it cannot edit (its webhooks could not be read) is a failure now, not after the question.
			readRows.push(
				result.failed > 0
					? { ...row, status: "fail", detail, problems: result.problem ? [result.problem] : [] }
					: { ...row, status: "skip", detail }
			);
		} catch (err) {
			const message = errorMessage(err);
			reads.push({ channel });
			report.channels.push({ channel, message });
			readRows.push({ ...row, status: "fail", detail: `could not read: ${message}` });
		}
	}
	const todo = reads.flatMap((r) =>
		r.result && r.result.toHide > 0 ? [{ channel: r.channel, result: r.result }] : []
	);
	const total = todo.reduce((sum, r) => sum + r.result.toHide, 0);
	const unreadable = readRows.some((r) => r.status === "fail");

	if (dryRun) {
		printCheckRows(readRows, print);
		const summary = summariseChecks(readRows);
		printCheckSummary(summary, print);
		print(`  would hide the previews of ${plural(total, "message")}; nothing was edited`);
		for (const r of reads) if (r.result) report.channels.push({ channel: r.channel, result: r.result });
		return { ...report, status: "dry-run" };
	}

	if (total === 0) {
		for (const r of reads) if (r.result) report.channels.push({ channel: r.channel, result: r.result });
		const rows = readRows.map((row) => (row.status === "skip" ? { ...row, status: "ok" as const } : row));
		printCheckRows(rows, print);
		printCheckSummary(summariseChecks(rows), print);
		return { ...report, status: unreadable ? "fail" : "ok" };
	}

	printCheckRows(readRows, print);
	print("");
	if (!input.yes) {
		const interactive = input.interactive ?? Boolean(process.stdin.isTTY);
		const where = todo.map((r) => `#${r.channel}`).join(", ");
		if (!interactive) {
			throw new NonInteractiveError(
				`\`cleanup embeds\` edits ${plural(total, "message")} in ${where}; pass --yes to run it without asking, or --dry-run to preview`
			);
		}
		const proceed = await (input.confirm ?? ((message) => confirm({ message, default: false })))(
			`Hide the link previews of ${plural(total, "message")} in ${where}? The links stay; the cards go.`
		);
		if (!proceed) {
			print(`  nothing was edited`);
			return { ...report, status: "cancelled" };
		}
	}

	const doneRows: CheckRow[] = [];
	for (const { channel } of todo) {
		const title = `#${channel}`;
		const id = `embeds:${channel}`;
		try {
			const result = await hide({ channel, limit });
			report.channels.push({ channel, result });
			report.hidden += result.hidden;
			const detail = `hid the previews of ${plural(result.hidden, "message")}`;
			const failed =
				result.stopped || result.failed > 0
					? [
							...(result.problem ? [result.problem] : []),
							...(result.left > 0
								? [`${plural(result.left, "message")} left; run the command again`]
								: []),
							...(result.failed > 0 ? [`${plural(result.failed, "message")} could not be edited`] : []),
						]
					: [];
			doneRows.push(
				failed.length > 0
					? { id, title, status: "fail", detail, problems: failed }
					: { id, title, status: "ok", detail, problems: [] }
			);
			if (result.ids.length > 0) {
				logger.info({ channel, ids: result.ids }, "cleanup embeds hid previews");
			}
		} catch (err) {
			const message = errorMessage(err);
			report.channels.push({ channel, message });
			doneRows.push({ id, title, status: "fail", detail: `could not hide: ${message}`, problems: [] });
		}
	}
	// A channel with nothing to hide, or that could not be read, keeps its row from the reading.
	const untouched = readRows
		.filter((row) => !todo.some((t) => `embeds:${t.channel}` === row.id))
		.map((row) => (row.status === "skip" ? { ...row, status: "ok" as const } : row));
	for (const r of reads) {
		if (r.result && !todo.some((t) => t.channel === r.channel)) {
			report.channels.push({ channel: r.channel, result: r.result });
		}
	}
	const rows = [...untouched, ...doneRows];
	printCheckRows(rows, print);
	printCheckSummary(summariseChecks(rows), print);
	if (rows.some((row) => row.status === "fail")) report.status = "fail";
	logger.info(
		{
			provider: notifications.providerName,
			channels: channels.length,
			hidden: report.hidden,
			status: report.status,
		},
		"cleanup embeds"
	);
	return report;
}
