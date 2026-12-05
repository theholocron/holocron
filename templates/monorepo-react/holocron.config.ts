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

const preset = compose(
	withNode(),
	withTypecheck(),
	withReact({
		test: { "run-chromatic": { projects: [{ tokenName: "PACKAGE_B", workingDir: "packages/package-b" }] } },
	}),
	withMonorepo(),
	withDocs(),
	withStorybookDeploy,
	withWiki()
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
		wiki: ["fern", { domain: "wiki.theholocron.dev", fernOrg: "holocron", icon: "fa-duotone fa-copy" }],
	},
	agent: "claude",
	skills: ["git-safety", "pr-workflow", "commit-standards", "security-review"],
});
