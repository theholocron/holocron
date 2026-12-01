/** A usable title, from {@link issueTitle}. */
export interface IssueTitleOk {
	/** The title is usable. */
	ok: true;
	/** The Conventional Commits title the issue gets. */
	title: string;
}

/** A note whose `type:` or `scope:` cannot be used, from {@link issueTitle}. */
export interface IssueTitleProblem {
	/** The note's `type:` or `scope:` is not usable. */
	ok: false;
	/** What is wrong, naming the allowed values where there are some. */
	problem: string;
}

/** What {@link issueTitle} decides about a note's title. */
export type IssueTitle = IssueTitleOk | IssueTitleProblem;
