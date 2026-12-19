import { style } from "@theholocron/kyber/ui";

import type { ReleaseLineState } from "../check-release.type.js";
import type { CheckReleaseReport, ReleaseLineReport } from "../run-check-release/index.js";

const MARK: Record<ReleaseLineState, (text: string) => string> = {
	released: style.success,
	failed: style.fail,
	pending: style.step,
	"not started": style.warn,
	skipped: style.warn,
	nothing: style.skip,
};

/** What the version column says: the release that went out, the one waiting, or the one the line is at. */
function versionOf(line: ReleaseLineReport, channel: string): string {
	if (line.state === "released" || line.state === "nothing") return line.current ?? "-";
	const next = line.next ?? `next ${channel}`;
	return line.current ? `${line.current} → ${next}` : next;
}

/** The lines `holocron check release` prints for one read: the run, a table of the release lines, and what was not readable. */
export function renderCheckRelease(report: CheckReleaseReport, options: { commits: boolean }): string[] {
	const out: string[] = [];
	out.push(
		report.run
			? style.header(`Release run ${report.run.id} on ${report.branch}: ${report.run.status}`) +
					style.dim(`  ${report.run.url}`)
			: style.header(`No release run found on ${report.branch}`)
	);
	const width = Math.max(5, ...report.lines.map((line) => line.id.length));
	const stateWidth = Math.max(5, ...report.lines.map((line) => line.state.length));
	const versionWidth = Math.max(7, ...report.lines.map((line) => versionOf(line, report.channel).length));
	for (const line of report.lines) {
		const count =
			line.count === 0
				? ""
				: `${line.count} commit${line.count === 1 ? "" : "s"}${line.bump ? ` (${line.bump})` : ""}`;
		const cells = [
			line.id.padEnd(width),
			line.state.padEnd(stateWidth),
			versionOf(line, report.channel).padEnd(versionWidth),
			count.padEnd(18),
			line.detail,
		];
		out.push(MARK[line.state](cells.join("  ").trimEnd()));
		if (options.commits) {
			for (const commit of line.commits)
				out.push(style.dim(`      ${commit.subject} (${commit.hash.slice(0, 7)})`));
		}
	}
	for (const note of report.notes) out.push(style.hint(`note: ${note}`));
	return out;
}
