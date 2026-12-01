import type { SentinelEvent } from "../../../utils/webhook/index.js";
import type { RequiredChecksTrigger } from "../required-checks.type.js";

/** A finished check run (`check_run.leaf`) that belongs to a pull request, else `undefined`. */
export function toRequiredChecksTrigger(event: SentinelEvent): RequiredChecksTrigger | undefined {
	const pullRequests = event.pullRequests ?? [];
	if (event.type !== "check_run.leaf" || event.headSha === undefined || event.checkName === undefined)
		return undefined;
	return pullRequests.length === 0 ? undefined : { sha: event.headSha, name: event.checkName, pullRequests };
}
