const DAY = 24 * 60 * 60 * 1000;

/**
 * Whether a closed pull request's post is past `feeds.prs.retainDays`: closed more than that many days before `now`. A
 * pull request with no known close time, or a feed with no `retainDays`, never is.
 */
export function pullRequestPostExpired(
	closedAt: string | undefined,
	retainDays: number | undefined,
	now: Date
): boolean {
	if (retainDays === undefined || closedAt === undefined) return false;
	return now.getTime() - new Date(closedAt).getTime() > retainDays * DAY;
}
