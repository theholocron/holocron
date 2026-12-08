/** The label that marks a pull request not to be merged yet; `start work --do-not-merge` puts it on one. */
export const DO_NOT_MERGE_LABEL = {
	name: "do not merge",
	color: "b60205",
	description: "Not to be merged yet",
} as const;

/**
 * The labels every repository gets from `setup`, with their GitHub colours (hex, no `#`) and descriptions. A
 * plugin that makes labels of its own, such as Linear's setup, takes the colour of the one with the same name.
 */
export const CANONICAL_LABELS = [
	{ name: "bug", color: "d73a4a", description: "Something isn't working" },
	{ name: "chore", color: "ededed", description: "Maintenance, no user-facing change" },
	{ name: "ci", color: "0075ca", description: "CI/CD pipeline changes" },
	{ name: "dependencies", color: "0366d6", description: "Dependency update" },
	{ name: "documentation", color: "0075ca", description: "Documentation only" },
	DO_NOT_MERGE_LABEL,
	{ name: "duplicate", color: "cfd3d7", description: "Already reported" },
	{ name: "enhancement", color: "a2eeef", description: "New feature or request" },
	{ name: "good first issue", color: "7057ff", description: "Good for newcomers" },
	{ name: "help wanted", color: "008672", description: "Extra attention needed" },
	{ name: "invalid", color: "e4e669", description: "Doesn't seem right" },
	{ name: "performance", color: "fbca04", description: "Performance improvement" },
	{ name: "question", color: "d876e3", description: "Further information requested" },
	{ name: "refactor", color: "cfd3d7", description: "Code restructuring" },
	{ name: "released", color: "ededed", description: "Included in a release" },
	{ name: "test", color: "bfd4f2", description: "Test-related changes" },
	{ name: "triage", color: "e4e669", description: "Needs investigation" },
	{ name: "wontfix", color: "ffffff", description: "Won't be addressed" },
] as const;

export const STALE_LABELS = [
	"github_actions",
	"javascript",
	"autorelease: pending",
	"autorelease: tagged",
	"released on @alpha",
];
