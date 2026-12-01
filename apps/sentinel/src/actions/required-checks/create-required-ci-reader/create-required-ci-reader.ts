import type { RequiredCiReader } from "../../pr-feed/read-pull-request-state/index.js";
import { readCommitVerdict } from "../read-commit-verdict/index.js";
import { requiredChecksFor } from "../required-checks-for/index.js";
import type { CreateRequiredCiReaderInput } from "./create-required-ci-reader.type.js";

/**
 * The #prs feed's way to read "CI" for a pull request that has no `ci / Required checks` run (holocron#2757): the same
 * decision the board and the feed's CI message use, over the check runs the feed already read, so it adds no list of
 * runs (only the config reads, cached, and the commit's statuses when the list names one). `undefined` leaves the feed's
 * own reading alone: a repo with an aggregate, a config it cannot read, or any failure (the feed must not fail for it).
 */
export function createRequiredCiReader(input: CreateRequiredCiReaderInput): RequiredCiReader {
	const requiredFor = input.requiredFor ?? requiredChecksFor;
	return async ({ baseRef, sha, checkRuns }) => {
		try {
			const gate = await requiredFor({ client: input.client, repo: input.repo, baseRef, sha, now: input.now });
			if (gate.status === "skipped") return undefined;
			const { state } = await readCommitVerdict({
				client: input.client,
				repo: input.repo,
				sha,
				required: gate.required,
				checkRuns,
			});
			return state === "success" ? "passing" : state === "failure" ? "failing" : state;
		} catch {
			return undefined;
		}
	};
}
