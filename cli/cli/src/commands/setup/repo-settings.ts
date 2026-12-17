import type { RepoSettings } from "../../plugin/index.js";

export const BALANCED_REPO_SETTINGS: RepoSettings = {
	allow_squash_merge: true,
	allow_merge_commit: false,
	allow_rebase_merge: false,
	// The squash commit's subject is the pull request title and its body the pull request body, so the subject
	// semantic-release reads is the title a person reviewed (#3348).
	squash_merge_commit_title: "PR_TITLE",
	squash_merge_commit_message: "PR_BODY",
	allow_auto_merge: true,
	allow_update_branch: true,
	delete_branch_on_merge: true,
	has_issues: true,
	has_discussions: false,
	has_projects: true,
	has_wiki: false,
	// web_commit_signoff_required is intentionally omitted: GitHub rejects this
	// field when the organization already enforces it at org level (422). Org-level
	// enforcement already covers every repo — no per-repo override is needed.
};
