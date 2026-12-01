import { describeFailure } from "../../ci-aggregate/describe-failure/index.js";
import { readPullRequest } from "../../ci-aggregate/read-pull-request/index.js";
import { readCommitVerdict } from "../read-commit-verdict/index.js";
import type { RequiredChecksPull, RequiredChecksSkip, RunRequiredChecksResult } from "../required-checks.type.js";
import { requiredChecksFor } from "../required-checks-for/index.js";
import type { RunRequiredChecksInput } from "./run-required-checks.type.js";

/** Judges the pull requests of a finished check run in a repo with no aggregate (#2757); reads only, never throws. */
export async function runRequiredChecks(input: RunRequiredChecksInput): Promise<RunRequiredChecksResult> {
	const { client, env, repo, trigger } = input;
	if (!env.SENTINEL_REPO) return { status: "skipped", reason: "SENTINEL_REPO is not set" };
	const now = input.now ?? Date.now();
	const requiredFor = input.requiredFor ?? requiredChecksFor;
	const pulls: RequiredChecksPull[] = [];
	const skipped: RequiredChecksSkip[] = [];
	const failures: string[] = [];

	for (const { number, baseRef: payloadBase } of trigger.pullRequests) {
		try {
			const read = () =>
				readPullRequest({ client, repo, number, sha: trigger.sha, now, cache: input.pullRequestCache });
			let pr = payloadBase === undefined ? await read() : undefined;
			const baseRef = payloadBase ?? pr?.base?.ref;
			if (baseRef === undefined) {
				skipped.push({ number, reason: "the pull request names no base branch" });
				continue;
			}
			const gate = await requiredFor({ client, repo, baseRef, sha: trigger.sha, name: trigger.name, now });
			if (gate.status === "skipped") {
				skipped.push({ number, reason: gate.reason, ...(gate.unreadable ? { unreadable: true } : {}) });
				continue;
			}
			pr ??= await read();
			if (pr.state !== "open") {
				skipped.push({ number, reason: "closed" });
				continue;
			}
			if (pr.head.sha !== trigger.sha) {
				skipped.push({ number, reason: "not the head commit any more" });
				continue;
			}
			const verdict = await readCommitVerdict({ client, repo, sha: trigger.sha, required: gate.required });
			pulls.push({
				number,
				sha: trigger.sha,
				state: verdict.state,
				from: gate.from,
				...(gate.why === undefined ? {} : { why: gate.why }),
				failing: verdict.failing.filter((f) => f.required).map((f) => f.name),
			});
		} catch (err) {
			failures.push(`#${number}: ${describeFailure(err)}`);
		}
	}
	if (failures.length > 0) return { status: "fail", reason: failures.join("; ") };
	if (pulls.length === 0) {
		return {
			status: "skipped",
			reason: skipped.map((s) => `#${s.number}: ${s.reason}`).join("; "),
			...(skipped.some((s) => s.unreadable) ? { unreadable: true } : {}),
		};
	}
	return { status: "ok", pulls, skipped };
}
