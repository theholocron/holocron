import type { BoardPullRequestChecks, SourceRequiredChecks } from "@theholocron/cli";

/** A finished check run that may be one of a no-aggregate repo's required checks, normalized from the webhook event. */
export interface RequiredChecksTrigger {
	/** The commit the check ran on. */
	sha: string;
	/**
	 * The check run's name, as GitHub sends it (`<caller job> / <called job>`). Left out when the verdict is of the
	 * commit and not of one check (a coalesced burst), so no name decides whether it is judged.
	 */
	name?: string;
	/** The pull requests the commit is in, each with its base branch when the payload gave one. */
	pullRequests: Array<{ number: number; baseRef?: string }>;
}

/** The checks a no-aggregate repo requires, and which source the list came from. */
export interface RequiredList {
	required: SourceRequiredChecks;
	/** `ruleset` when the live ruleset gave the list, `config` when the config at the base ref did. */
	from: "ruleset" | "config";
	/** Why the live ruleset was not used; set only when `from` is `config`. */
	why?: string;
}

/**
 * What {@link requiredChecksFor} decides for one pull request's commit: the list that gates it, or why Sentinel does
 * nothing. `unreadable` marks a config Sentinel could not read, which is logged as a warning, never guessed (it does not
 * assume `actions`).
 */
export type RequiredChecksFor = RequiredChecksGated | RequiredChecksSkipped;

/** A repo with no aggregate, and the list that gates the pull request's commit. */
export interface RequiredChecksGated extends RequiredList {
	status: "required";
}

/** Sentinel does nothing: the reason, and whether it is a config it could not read. */
export interface RequiredChecksSkipped {
	status: "skipped";
	reason: string;
	unreadable?: boolean;
}

/** The verdict of one pull request's head commit, as {@link runRequiredChecks} reports it. */
export interface RequiredChecksPull {
	number: number;
	sha: string;
	state: BoardPullRequestChecks;
	/** Where the list came from. */
	from: RequiredList["from"];
	/** Why the live ruleset was not the list; set only when `from` is `config`. */
	why?: string;
	/** The names of the failing required checks. */
	failing: string[];
}

/** A pull request {@link runRequiredChecks} left alone, and why. */
export interface RequiredChecksSkip {
	number: number;
	reason: string;
	/** True when the reason is a config Sentinel could not read. */
	unreadable?: boolean;
}

/**
 * `skipped` is a normal state (not a required check, a repo with an aggregate, an unreadable config, nothing set up),
 * `ok` lists the verdict of each pull request that was evaluated, `fail` is an unexpected error.
 */
export type RunRequiredChecksResult =
	| RequiredChecksSkipped
	| { status: "ok"; pulls: RequiredChecksPull[]; skipped: RequiredChecksSkip[] }
	| { status: "fail"; reason: string };
