import type { RequiredCiReader } from "../../pr-feed/read-pull-request-state/index.js";
import { readCommitVerdict } from "../read-commit-verdict/index.js";
import { requiredChecksFor } from "../required-checks-for/index.js";
import type { CreateRequiredCiReaderInput } from "./create-required-ci-reader.type.js";

/** The feed's CI for a pull request with no aggregate run (#2757), over the runs it already read; never throws. */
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
