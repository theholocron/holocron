import { defineConfig } from "@theholocron/cli";
import type { Capability } from "@theholocron/cli/presets";
import { compose, withCapabilities } from "@theholocron/cli/presets";

const { withDocs, withNode, withTypecheck, withWiki } = withCapabilities;

// Sentinel (its App is installed on every repository) posts the three diff-only lint checks, so no Actions
// workflow runs them.
const withChecks: Capability = {
	id: "checks",
	requires: ["node"],
	tasks: [
		{ name: "lint:editorconfig", required: true, sentinel: true },
		{ name: "lint:markdown", required: true, sentinel: true },
		{ name: "lint:commits", required: true, sentinel: true },
		{ name: "validate:deps", required: true },
	],
};

const preset = compose(withNode(), withTypecheck(), withDocs(), withWiki(), withChecks);

// `holocron new repo` renames `node-template` and fills `<description>` and `<homepage>`; `holocron sync` then writes
// the workflows, hooks and configs this template does not keep.
export default defineConfig({
	...preset,
	description: "<description>",
	homepage: "<homepage>",
	repo: {
		...preset.repo,
		name: "theholocron/node-template",
		teams: [{ slug: "gatekeepers", permission: "maintain" }],
		topics: ["nodejs", "template", "typescript", "library"],
		properties: {
			...preset.repo?.properties,
			uses_external_packages: false,
		},
		// `publish-wiki` and `deploy-docs` read these organization secrets, whose reader lists name only the repositories
		// that existed when `holocron sync secrets` wrote them: `holocron setup` adds this repository to the readers (#3093).
		secrets: {
			grant: [{ org: "theholocron", keys: ["HOLOCRON_FERN_TOKEN", "HOLOCRON_CLOUDFLARE_TOKEN"] }],
		},
	},
	tasks: [
		...preset.tasks,
		// The secret scan is no per-template decision: every repo made from a template runs it.
		{ name: "scan:secrets", required: true },
		"lint:unused",
		{ name: "release", with: { "run-build": true } },
		"sync-repo",
	],
	providers: {
		...preset.providers,
		// Tokens come from the 1Password Environment of this repository, or of the one `new repo` ran in while it sets this
		// repository up (`HOLOCRON_CREDENTIALS_REPO`, #3071, #3074).
		credentials: ["1password"],
		secrets: "github",
		wiki: ["fern", { domain: "wiki.theholocron.dev", fernOrg: "holocron", icon: "fa-duotone fa-copy" }],
	},
	agent: "claude",
	skills: ["git-safety", "pr-workflow", "commit-standards", "security-review"],
});
