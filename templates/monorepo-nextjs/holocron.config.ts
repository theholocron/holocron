import { defineConfig } from "@theholocron/cli";
import { compose, withCapabilities } from "@theholocron/cli/presets";

const { withDocs, withMonorepo, withNextjs, withNode, withTypecheck, withWiki } = withCapabilities;

const preset = compose(
	withNode(),
	withTypecheck(),
	...withNextjs({ test: { "wait-on-url": "http://localhost:3000", "run-chromatic": true } }),
	withDocs(),
	withWiki(),
	withMonorepo()
);

// `holocron new repo` renames `monorepo-nextjs-template` and fills `<description>` and `<homepage>`; `holocron sync` then
// writes the workflows, hooks, `turbo.json` and configs this template does not keep.
export default defineConfig({
	...preset,
	description: "<description>",
	homepage: "<homepage>",
	repo: {
		...preset.repo,
		name: "theholocron/monorepo-nextjs-template",
		teams: [{ slug: "gatekeepers", permission: "maintain" }],
		topics: ["monorepo", "nextjs", "pnpm", "react", "template", "typescript", "vite"],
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
		"lint:unused",
		{ name: "release", with: { "run-build": true } },
		"sync-repo",
		{
			name: "deploy-docs",
			with: {
				preview: true,
				storybook: [
					{ name: "web", path: "apps/web" },
					{ name: "ui", path: "packages/ui" },
				],
			},
		},
	],
	providers: {
		...preset.providers,
		secrets: "github",
		wiki: ["fern", { domain: "wiki.theholocron.dev", fernOrg: "holocron", icon: "fa-duotone fa-copy" }],
	},
	agent: "claude",
	skills: ["git-safety", "pr-workflow", "commit-standards", "security-review"],
});
