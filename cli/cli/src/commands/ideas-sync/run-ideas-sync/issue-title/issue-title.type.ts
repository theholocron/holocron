/** What {@link issueTitle} decides about a note's title. */
export type IssueTitle =
	| {
			/** The title is usable. */
			ok: true;
			/** The Conventional Commits title the issue gets. */
			title: string;
	  }
	| {
			/** The note's `type:` or `scope:` is not usable. */
			ok: false;
			/** What is wrong, naming the allowed values where there are some. */
			problem: string;
	  };
