import { sanitizeDetail } from "@theholocron/kyber/ui";

import type { NotificationsCheck } from "../doctor-notifications/doctor-notifications.type.js";
import { resultRow, skipRow } from "../notification-check-rows/index.js";
import type { ReleaseThreadChecksInput } from "./release-thread-checks.type.js";

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const TITLE = "bot can create release threads in #releases";

/**
 * The step of `doctor notifications` for release announcements (`sync releases`, SPEC-0119): when the layout has a
 * `releases` channel, the bot can create public threads there and send in them, read from `inspect` after the
 * channel's own overwrites (`botThreads.post`). Read-only. No row when the layout has no `releases` channel.
 */
export function releaseThreadChecks(input: ReleaseThreadChecksInput): NotificationsCheck[] {
	const { layout, found } = input;
	const declared = (layout.categories ?? [])
		.flatMap((cat) => (cat.channels ?? []).map((channel) => ({ cat: cat.name, channel })))
		.find(({ channel }) => same(channel.name, "releases"));
	if (!declared) return [];
	if (!found) return [skipRow("release-threads", TITLE, "not checked: could not read the server")];
	const have = found.channels.find((c) => same(c.name, "releases"));
	const problems: string[] = [];
	if (!have) {
		problems.push("#releases: missing from the server");
	} else if (have.botThreadsError) {
		problems.push(`#releases: could not read the bot's permissions (${sanitizeDetail(have.botThreadsError)})`);
	} else if (!have.botThreads) {
		problems.push("#releases: the provider did not report the bot's permissions");
	} else if (!have.botThreads.post) {
		problems.push(
			"#releases: the bot cannot create public threads there (needs Create Public Threads and Send Messages in Threads)"
		);
	}
	return [resultRow("release-threads", TITLE, problems, "the bot can create threads in #releases")];
}
