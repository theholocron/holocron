import { describeFailure } from "../../ci-aggregate/describe-failure/index.js";
import { readPullRequest } from "../../ci-aggregate/read-pull-request/index.js";
import { readCommitVerdict } from "../read-commit-verdict/index.js";
import type { RequiredChecksPull, RequiredChecksSkip, RunRequiredChecksResult } from "../required-checks.type.js";
import { requiredChecksFor } from "../required-checks-for/index.js";
import type { RunRequiredChecksInput } from "./run-required-checks.type.js";

/**
 * Judges the pull requests a finished check run belongs to, in a repository with no `ci / Required checks` aggregate
 * (holocron#2757, spec `tech-checks-without-aggregate`, step 4). Everything is read from the API, never the payload.
 * Per pull request, cheapest first: the config at the base branch says the repo has no aggregate and the list of required
 * checks (the live ruleset's, else the config's), and a check that is not on it ends the read there (a cached config read,
 * no call of its own); the config at the head commit must agree (one that cannot be read means Sentinel does nothing, and
 * says so); the pull request must still be open with this commit as its head; then one list of the commit's check runs
 * (and its statuses only when the list names one) gives `requiredChecksVerdict()`.
 *
 * It decides and reports; it changes nothing. The handler hands a `success` or `failure` to the board and the #prs feed
 * as if the aggregate had finished, and a `pending` or `none` changes nothing. Quietly `skipped` when `SENTINEL_REPO` is not
 * set (the board and the feed are off then), for a repo that has an aggregate and for a check that is not required. Never
 * throws: a read that fails is the result's `fail`.
 */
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
