import { defineConfig } from "@theholocron/cli";
import type { Capability } from "@theholocron/cli/presets";
import { compose, withCapabilities } from "@theholocron/cli/presets";

const { withDocs, withMonorepo, withNode, withReact, withTypecheck, withWiki } = withCapabilities;

// The docs site also publishes the Storybook of `packages/package-b` under `/sandbox/`.
const withStorybookDeploy: Capability = {
	id: "storybook-deploy",
	requires: ["docs"],
	tasks: [
		{
			name: "deploy-docs",
			with: { preview: true, storybook: [{ name: "package-b", path: "packages/package-b" }] },
		},
	],
};

// Sentinel (its App is installed on every repository) posts the three diff-only lint checks, so no Actions
// workflow runs them; `affected` runs only the packages a pull request changes (`turbo --affected`).
const withChecks: Capability = {
	id: "checks",
	requires: ["node"],
	tasks: [
		{ name: "lint:editorconfig", required: true, sentinel: true },
		{ name: "lint:markdown", required: true, sentinel: true },
		{ name: "lint:commits", required: true, sentinel: true },
		{ name: "validate:deps", required: true },
		{ name: "typecheck", required: true, with: { affected: true } },
	],
};

const preset = compose(
	withNode(),
	withTypecheck(),
	withReact({
		test: {
			affected: true,
			"run-chromatic": { projects: [{ tokenName: "PACKAGE_B", workingDir: "packages/package-b" }] },
		},
	}),
	withMonorepo(),
	withDocs(),
	withStorybookDeploy,
	withWiki(),
	withChecks
);

// `holocron new repo` renames `monorepo-react-template` and fills `<description>` and `<homepage>`; `holocron sync` then
// writes the workflows, hooks, `turbo.json` and configs this template does not keep.
export default defineConfig({
	...preset,
	description: "<description>",
	homepage: "<homepage>",
	repo: {
		...preset.repo,
		name: "theholocron/monorepo-react-template",
		teams: [{ slug: "gatekeepers", permission: "maintain" }],
		topics: ["monorepo", "pnpm", "react", "template", "typescript", "vite"],
		properties: {
			...preset.repo?.properties,
			uses_external_packages: false,
		},
	},
	tasks: [
		...preset.tasks,
		// The secret scan is no per-template decision: every repo made from a template runs it.
		{ name: "scan:secrets", required: true },
		// `turbo.json` is generated from the tasks: without `build`, `turbo run build` finds no such task.
		"build",
		{ name: "release", with: { "run-build": true } },
		"sync-repo",
	],
	providers: {
		...preset.providers,
		// Tokens come from the 1Password Environment of this repository, or of the one `new repo` ran in while it sets this
		// repository up (`HOLOCRON_CREDENTIALS_REPO`, #3071, #3074).
		credentials: ["1password"],
		wiki: ["fern", { domain: "wiki.theholocron.dev", fernOrg: "holocron", icon: "fa-duotone fa-copy" }],
	},
	agent: "claude",
	skills: ["git-safety", "pr-workflow", "commit-standards", "security-review"],
});
