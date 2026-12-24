import type { CheckRow } from "@theholocron/kyber/ui";

import type { CiWorkflowFile, RemoteFetch } from "./doctor-ci.type.js";
import { hostedPaths } from "./hosted-paths.js";
import { CI_TAG, HOLOCRON_REPO, RAW } from "./remote-constants.js";

const ID = "refs";
const TITLE = `every ${CI_TAG} reference resolves`;

/** A workflow file holds itself at its path; an action is a folder with an `action.yml` (or `.yaml`) in it. */
async function resolves(read: RemoteFetch, path: string): Promise<number> {
	const url = (p: string) => `${RAW}/${HOLOCRON_REPO}/${CI_TAG}/${p}`;
	if (/\.ya?ml$/.test(path)) return (await read(url(path))).status;
	const yml = (await read(url(`${path}/action.yml`))).status;
	return yml === 200 ? 200 : yml === 404 ? (await read(url(`${path}/action.yaml`))).status : yml;
}

/**
 * The `refs` row: each workflow file and action the repository's workflows name at the tag exists at the tag. A path
 * that answers 404 fails with the files that name it; one that cannot be read at all (no answer, a rate limit) is a skip
 * for the whole row, so a network problem never reads as a broken reference.
 */
export async function refsRow(workflows: readonly CiWorkflowFile[], read: RemoteFetch): Promise<CheckRow> {
	const paths = hostedPaths(workflows);
	if (paths.length === 0) {
		return { id: ID, title: TITLE, status: "skip", detail: `no workflow names a file at ${CI_TAG}`, problems: [] };
	}
	const answers = await Promise.all(
		paths.map(async (hosted) => ({ hosted, status: await resolves(read, hosted.path) }))
	);
	const unread = answers.filter(({ status }) => status !== 200 && status !== 404);
	if (unread.length > 0) {
		const first = unread[0]!;
		return {
			id: ID,
			title: TITLE,
			status: "skip",
			detail: `could not read ${first.hosted.path} (HTTP ${first.status || "no answer"})`,
			problems: [],
		};
	}
	const missing = answers.filter(({ status }) => status === 404);
	if (missing.length > 0) {
		return {
			id: ID,
			title: TITLE,
			status: "fail",
			detail: `${missing.length} of ${paths.length} missing at ${CI_TAG}`,
			problems: missing.map(
				({ hosted }) => `${hosted.path}: not at ${CI_TAG} (named by ${hosted.files.join(", ")})`
			),
		};
	}
	return { id: ID, title: TITLE, status: "ok", detail: `${paths.length} found at ${CI_TAG}`, problems: [] };
}
