import type { CheckRow } from "@theholocron/kyber/ui";

import type { RemoteFetch } from "./doctor-ci.type.js";
import { API, CI_TAG, HOLOCRON_REPO } from "./remote-constants.js";

const ID = "tag";
const TITLE = `${CI_TAG} exists in ${HOLOCRON_REPO}`;

/** The `tag` row: the tag every caller pins the hosted files to exists. A read that fails or is rate limited is a skip, not a fail. */
export async function tagRow(read: RemoteFetch): Promise<CheckRow> {
	const res = await read(`${API}/repos/${HOLOCRON_REPO}/git/ref/tags/${CI_TAG}`);
	if (res.status === 200) {
		const sha = /"sha"\s*:\s*"([0-9a-f]{7,40})"/.exec(res.text)?.[1];
		return { id: ID, title: TITLE, status: "ok", detail: sha ? `at ${sha.slice(0, 9)}` : "found", problems: [] };
	}
	if (res.status === 404) {
		return {
			id: ID,
			title: TITLE,
			status: "fail",
			detail: "no such tag",
			problems: [`${HOLOCRON_REPO} has no ${CI_TAG} tag, so every caller that pins it fails to resolve`],
		};
	}
	return {
		id: ID,
		title: TITLE,
		status: "skip",
		detail: `could not read the tag (HTTP ${res.status || "no answer"})`,
		problems: [],
	};
}
