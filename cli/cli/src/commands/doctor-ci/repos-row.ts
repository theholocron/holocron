import type { CheckRow } from "@theholocron/kyber/ui";

import { cloneOrg, findReferences, HOST_REPO, isCall, type ScannedRepo } from "../probe/references/index.js";

const ID = "repos";

/**
 * The `repos` row (`doctor ci --scan`): which repositories of the org still call the frozen workflows and actions in
 * `<org>/.github` (a live `uses:` line, the same count `holocron probe ci refs` makes). Each is named with how many
 * calls it has. It clones every active repository, so it is never part of `doctor --all`. With no org, or a scan that
 * cannot run (no `gh`, no network), the row is a skip, never a failure.
 */
export function reposRow(org: string | undefined, clone: (org: string) => ScannedRepo[] = cloneOrg): CheckRow {
	const title = `no repository of ${org ?? "the org"} still calls the frozen ${HOST_REPO} files`;
	if (!org) return { id: ID, title, status: "skip", detail: "the config has no org to scan", problems: [] };
	let repos: ScannedRepo[];
	let calls: Map<string, number>;
	try {
		repos = clone(org);
		const needle = `${org}/${HOST_REPO}/.github/`;
		calls = new Map();
		for (const repo of repos) {
			if (repo.name === HOST_REPO) continue;
			const live = findReferences(repo, needle).filter(isCall).length;
			if (live > 0) calls.set(repo.name, live);
		}
	} catch (err) {
		const reason = err instanceof Error ? err.message.split("\n")[0] : "unknown error";
		return { id: ID, title, status: "skip", detail: `could not scan the org (${reason})`, problems: [] };
	}
	if (calls.size === 0) {
		return { id: ID, title, status: "ok", detail: `${repos.length} repositories scanned`, problems: [] };
	}
	return {
		id: ID,
		title,
		status: "fail",
		detail: `${calls.size} of ${repos.length} repositories`,
		problems: [...calls].map(([name, count]) => `${name}: ${count} live call${count === 1 ? "" : "s"}`),
	};
}
