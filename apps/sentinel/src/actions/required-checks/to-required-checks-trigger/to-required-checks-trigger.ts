import type { SentinelEvent } from "../../../utils/webhook/index.js";
import type { RequiredChecksTrigger } from "../required-checks.type.js";

/**
 * A finished check run that might be one of a no-aggregate repo's required checks, or `undefined` for any other event
 * (and for a run that belongs to no pull request, such as a fork's). Every completed check run that is not the aggregate
 * arrives as `check_run.leaf`, so nothing in the webhook parser changes: the name is judged against the repository's
 * list later, before anything is fetched beyond a cached config read.
 */
export function toRequiredChecksTrigger(event: SentinelEvent): RequiredChecksTrigger | undefined {
	const pullRequests = event.pullRequests ?? [];
	if (event.type !== "check_run.leaf" || event.headSha === undefined || event.checkName === undefined)
		return undefined;
	return pullRequests.length === 0 ? undefined : { sha: event.headSha, name: event.checkName, pullRequests };
}
