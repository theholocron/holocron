/**
 * The link that opens a repository's Issues page with a view's filter typed in, so saving the view is one click and a
 * paste (spec `tech-issue-views`, #2733).
 *
 * @param owner - The repository's owner.
 * @param name - The repository's name.
 * @param filter - The view's filter text.
 * @returns `https://github.com/<owner>/<name>/issues?q=<url-encoded filter>`.
 */
export function viewLink(owner: string, name: string, filter: string): string {
	return `https://github.com/${owner}/${name}/issues?q=${encodeURIComponent(filter)}`;
}
