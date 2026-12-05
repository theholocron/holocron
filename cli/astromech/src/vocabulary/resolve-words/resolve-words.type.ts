/** The words name one task. */
export interface ResolvedTask {
	kind: "task";
	/** The flat id. */
	id: string;
	/** The words left after the name: forwarded to the task, with the passthrough. */
	rest: string[];
}

/** The words name a suite (`test`): every configured leaf. */
export interface ResolvedSuite {
	kind: "suite";
	suite: string;
	rest: string[];
}

/** What the words after `holocron run` name. */
export type ResolvedWords = ResolvedTask | ResolvedSuite | { kind: "unknown" };
