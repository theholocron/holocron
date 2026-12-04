import type { CheckRow } from "@theholocron/kyber/ui";

import type { RemoteFetch } from "./doctor-ci.type.js";
import { API, DOT_GITHUB_REPO, FROZEN_NOTICE, RAW } from "./remote-constants.js";

const ID = "frozen";
const TITLE = `the workflows left in ${DOT_GITHUB_REPO} say they are frozen`;

/**
 * The `frozen` row: every workflow still in `theholocron/.github` carries the deprecation notice, so nobody mistakes a
 * copy for the live reusable. A file without it is one callers may still use unmarked (a repo still calling
 * `security.yml@main` is why it is there), so it fails with the file names. A read that cannot be made is a skip.
 */
export async function frozenRow(read: RemoteFetch): Promise<CheckRow> {
	const listing = await read(`${API}/repos/${DOT_GITHUB_REPO}/contents/.github/workflows`);
	if (listing.status !== 200) {
		return {
			id: ID,
			title: TITLE,
			status: "skip",
			detail: `could not list them (HTTP ${listing.status || "no answer"})`,
			problems: [],
		};
	}
	let names: string[];
	try {
		names = (JSON.parse(listing.text) as Array<{ name?: unknown }>)
			.map((entry) => entry.name)
			.filter((name): name is string => typeof name === "string" && /\.ya?ml$/.test(name))
			.sort();
	} catch {
		return { id: ID, title: TITLE, status: "skip", detail: "the listing was not JSON", problems: [] };
	}
	const files = await Promise.all(
		names.map(async (name) => ({
			name,
			res: await read(`${RAW}/${DOT_GITHUB_REPO}/main/.github/workflows/${name}`),
		}))
	);
	const unread = files.find(({ res }) => res.status !== 200);
	if (unread) {
		return {
			id: ID,
			title: TITLE,
			status: "skip",
			detail: `could not read ${unread.name} (HTTP ${unread.res.status || "no answer"})`,
			problems: [],
		};
	}
	const unmarked = files.filter(({ res }) => !res.text.split("\n", 15).some((line) => line.includes(FROZEN_NOTICE)));
	if (unmarked.length > 0) {
		return {
			id: ID,
			title: TITLE,
			status: "fail",
			detail: `${unmarked.length} of ${files.length} carry no notice`,
			problems: unmarked.map(({ name }) => `${name}: no "${FROZEN_NOTICE}" notice`),
		};
	}
	return {
		id: ID,
		title: TITLE,
		status: "ok",
		detail: `${files.length} of ${files.length} carry the notice`,
		problems: [],
	};
}
