import { compareVersions } from "@theholocron/astromech";

import type { LineTag, ReleaseCommit, ReleaseLineSpec } from "../check-release.type.js";
import { type Bump, commitBump } from "../commit-bump/index.js";
import type { LinePlan, PlanLineInput } from "./plan-line.type.js";

const VERSION = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/;
const RANK: Record<Bump, number> = { patch: 0, minor: 1, major: 2 };

/** The channel a version publishes to: `latest`, or the first prerelease identifier. */
function channelOf(version: string): string | undefined {
	const match = VERSION.exec(version);
	if (!match) return undefined;
	return match[4] === undefined ? "latest" : match[4].split(".")[0];
}

/** The newest tag of the line on `channel`. */
function newestTag(spec: ReleaseLineSpec, tags: PlanLineInput["tags"], channel: string): LineTag | undefined {
	let newest: LineTag | undefined;
	for (const tag of tags) {
		if (!tag.name.startsWith(spec.tagPrefix)) continue;
		const version = tag.name.slice(spec.tagPrefix.length);
		if (channelOf(version) !== channel) continue;
		if (newest === undefined || compareVersions(version, newest.version) > 0) newest = { ...tag, version };
	}
	return newest;
}

/** Whether `file` is at or under `folder`. */
const under = (file: string, folder: string): boolean => file === folder || file.startsWith(`${folder}/`);

/** Whether the commit touches the line: a group's folder, or for the repo-wide line anything outside every group. */
function inLine(commit: ReleaseCommit, spec: ReleaseLineSpec, groups: readonly string[]): boolean {
	return spec.group === undefined
		? commit.files.some((file) => !groups.some((group) => under(file, group)))
		: commit.files.some((file) => under(file, spec.group as string));
}

/** `last` raised by `bump`; with no last release a line starts at 1.0.0. */
function raise(last: string | undefined, bump: Bump): string {
	const match = last === undefined ? undefined : VERSION.exec(last);
	if (!match) return "1.0.0";
	const [major, minor, patch] = [Number(match[1]), Number(match[2]), Number(match[3])];
	if (bump === "major") return `${major + 1}.0.0`;
	return bump === "minor" ? `${major}.${minor + 1}.0` : `${major}.${minor}.${patch + 1}`;
}

/**
 * What a release line would release if it ran now, by the rules of the org's semantic-release config: the commits
 * since the line's newest tag on the channel that touch the line (a group's folder, or for the repo-wide line anything
 * outside every group) and that release something (`commitBump`), the biggest bump among them and the version that
 * makes. A group whose release config names more paths than its folder (`ci`'s generated reusables) counts only its
 * folder here.
 */
export function planLine(input: PlanLineInput): LinePlan {
	const lastTag = newestTag(input.spec, input.tags, input.channel);
	const counting: ReleaseCommit[] = [];
	let bump: Bump | undefined;
	for (const commit of input.commitsSince(lastTag?.name)) {
		const found = commitBump(commit.subject, commit.body);
		if (found === undefined || !inLine(commit, input.spec, input.groups)) continue;
		counting.push(commit);
		if (bump === undefined || RANK[found] > RANK[bump]) bump = found;
	}
	return {
		...(lastTag ? { lastTag } : {}),
		counting,
		...(bump ? { bump } : {}),
		...(bump && input.channel === "latest" ? { nextVersion: raise(lastTag?.version, bump) } : {}),
	};
}
