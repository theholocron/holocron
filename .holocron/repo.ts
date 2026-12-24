import type { RepoConfig } from "@theholocron/cli";

// The repository settings `holocron setup` and `holocron sync secrets` apply: teams, topics, Actions variables and
// the secrets to sync. `holocron.config.ts` keeps `repo.defaultBranch` (Sentinel needs it before it can know which
// branch to read `.holocron/` from) and the keys the preset gives (`protection`, `properties`): a key set there and
// here is an error. NAMES ONLY in this file: the directory is public, so no secret value goes here, ever.
// The import is type-only on purpose: Sentinel evaluates this file from the default branch, so it pulls in no runtime code.
export default {
	teams: [{ slug: "gatekeepers", permission: "maintain" }],
	// The status checks the default branch's ruleset requires, each on its own (#2636): `holocron setup` writes exactly this
	// list and `holocron doctor repo` compares the ruleset with it. It is the whole list, so a new task's check is required
	// only once it is added here. The `ci / Required checks` aggregate is not one of them (`ci.aggregate: none`).
	requiredChecks: [
		"validate:dco / Run Developer Certificate of Origin",
		"typecheck / Run tsc --noEmit",
		"lint:code / Run eslint, actionlint and prettier",
		// Sentinel runs this task (`sentinel: true`) and names its check `Run editorconfig`; the Actions job it replaced was
		// `Run editorconfig-checker`. The task table derives the name that posts for a Sentinel task since #3145, so this
		// line now only repeats it (the list is written out in full).
		"lint:editorconfig / Run editorconfig",
		"lint:markdown / Run markdownlint",
		"lint:data / Run yamllint",
		"scan:secrets / Run betterleaks",
		"lint:commits / Run commitlint",
		"validate:specs / Validate ADRs and specs",
		"validate:docs / Validate docs",
		"test:unit / Conclusion",
		"build / Build every workspace",
		"lint:unused / Run knip",
		"measure:bundle / Upload bundle stats to Codecov",
		"codecov/patch",
		"codecov/project",
		"codecov/patch/documentation",
		"validate:deps / Check dependency catalogs",
		"validate:generated / Check generated files",
		"validate:hold / Check for a merge hold",
	],
	topics: ["automation", "cli", "developer-tools", "holocron", "nodejs", "typescript"],
	// The deployment Environments beside `staging` and `production` that `holocron setup` makes (#2674). The production
	// Sentinel deploy job names this one, so it waits for a required reviewer, and the Vercel token is this Environment's
	// secret, written from the `prod` layer by `holocron sync secrets --env prod` (the entry in `secrets.sync` below, #2745). Reviewers are GitHub's numeric
	// ids (not secrets): `gh api users/<login> --jq .id`, or `gh api orgs/<org>/teams/<slug> --jq .id` for a team. A person
	// who starts a deploy may approve it, because the maintainer is the only reviewer.
	// `sentinel-preview` has no reviewer: the preview deploy runs by itself after an `alpha` release, and the Environment
	// only holds that instance's own Vercel token, written from the `preview` layer by `holocron sync secrets --env preview`.
	// Branches besides the default one that `holocron setup` protects (#2894): `alpha` is the prerelease branch, so it
	// gets a ruleset `holocron-branch-alpha` with the default branch's rules, required checks and bypass, and
	// `holocron doctor repo` compares it. Plain names only; the default branch is always protected.
	protectedBranches: ["alpha"],
	environments: [
		{
			name: "sentinel-production",
			reviewers: [{ type: "User", id: 5769156 }],
			preventSelfReview: false,
		},
		{ name: "sentinel-preview" },
		// The CircleCI backup switch (#3176): the `switch-circleci` job names this one, so it waits for a reviewer, and the
		// CircleCI token and project slug are its secrets (the entry in `secrets.sync` below).
		{
			name: "ci-circleci",
			reviewers: [{ type: "User", id: 5769156 }],
			preventSelfReview: false,
		},
	],
	// Dependabot must not propose these versions (#3373). editorconfig 4.0.3 `require()`s the ESM-only `verkit` and fails
	// Sentinel's `dependencies-load` test (#3351); drop the entry once upstream fixes it.
	dependabot: { ignore: [{ name: "editorconfig", versions: ["4.0.3"] }] },
	// Organization Actions variables the reusable workflows read as `vars.NAME`. Their values are edited in the
	// `ci` layer of the 1Password Environments (`theholocron/holocron - ci`) and written by `holocron sync secrets --env ci`. Names only; a key blank or
	// missing in the Environment is skipped, so GitHub keeps its value.
	// A name here must not also be a literal in `variables.org`. Anything else already set in the org is left alone
	// (no `prune`). `doctor secrets` expects every key listed here at its scope.
	// HOLOCRON_CLOUDFLARE_PAGES_PROJECT is synced because every caller in this org shares one Pages project (`<org>-preview`, the
	// name the generated callers pass as `cloudflare-project`); a repo that needs a different project passes the
	// `cloudflare-project` input, which wins over the variable. HOLOCRON_POSTHOG_PROJECT_TOKEN is a publishable key, not a secret;
	// the CLI keeps its compiled-in key as the fallback for installed copies. HOLOCRON_SENTRY_DSN is a variable, not a secret: a
	// DSN is a public ingest key built to be embedded in client code; the CLI's telemetry reads it before `SENTRY_DSN`.
	// SENTINEL_GITHUB_APP_ID is public (shown on the App's settings page); the workflows read `vars.` first, then the old secret.
	variables: {
		// Switches the release's `Publish the templates` step from a dry run to a real publish of the eight template repos
		// (#2960): `holocron setup` writes it, and the step reads it as `vars.HOLOCRON_TEMPLATES_PUBLISH`. Delete the line and
		// run setup with `prune`, or set it to anything but `true`, to go back to a dry run on every push.
		repo: { HOLOCRON_TEMPLATES_PUBLISH: "true" },
		sync: [
			{
				layer: "ci",
				scope: "org=theholocron",
				keys: [
					"HOLOCRON_AXIOM_DATASET",
					"HOLOCRON_CLOUDFLARE_ACCOUNT_ID",
					"HOLOCRON_CLOUDFLARE_PAGES_PROJECT",
					"HOLOCRON_POSTHOG_PROJECT_TOKEN",
					"HOLOCRON_SENTRY_DSN",
					"HOLOCRON_SENTRY_ORG",
					"HOLOCRON_TURBO_TEAM",
					"HOLOCRON_VERCEL_TEAM_ID",
					"SENTINEL_GITHUB_APP_ID",
				],
			},
		],
	},
	// The GitHub secrets the `ci` layer of the 1Password Environments fills (`holocron sync secrets --env ci`,
	// `theholocron/holocron - ci`, #1702, #2069): change one in 1Password, run the sync, and both scopes are updated. Names
	// only. A key that is blank in the Environment is skipped, so a placeholder never overwrites a working secret.
	// `doctor secrets` expects every key listed here at its scope.
	secrets: {
		// CircleCI reports no expiry, so the day is declared here and `check-tokens` fails from 7 days before it (#3185).
		// The `dev` and `ci` tokens were made together. Change the date when they are renewed.
		expires: { HOLOCRON_CIRCLECI_TOKEN: "2027-12-09", HOLOCRON_STATUS_TOKEN: "2027-12-10" },
		sync: [
			// Organization secrets name who can read them (`repos`, visibility `selected`; never every repository, #2062).
			// Read by `holocron` and by the frozen reusables and actions in `.github`, which read them by these names.
			{
				layer: "ci",
				scope: "org=theholocron",
				repos: ["theholocron/holocron", "theholocron/.github"],
				keys: [
					"HOLOCRON_ADMIN_TOKEN",
					"HOLOCRON_AXIOM_TOKEN",
					"HOLOCRON_DEPLOY_TOKEN",
					"HOLOCRON_ISSUES_TOKEN",
					"HOLOCRON_ORG_TOKEN",
					"HOLOCRON_READ_TOKEN",
					"HOLOCRON_RELEASE_TOKEN",
					"HOLOCRON_SYNC_TOKEN",
				],
			},
			// Read by repositories made from a template too, which `holocron setup` adds to the readers through
			// `repo.secrets.grant` (#3093): `keepReaders` keeps them when this sync writes the secrets, and `doctor secrets`
			// expects them.
			{
				layer: "ci",
				scope: "org=theholocron",
				repos: ["theholocron/holocron", "theholocron/.github"],
				keepReaders: true,
				keys: ["HOLOCRON_FERN_TOKEN"],
			},
			{
				layer: "ci",
				scope: "org=theholocron",
				repos: ["theholocron/holocron"],
				keepReaders: true,
				keys: ["HOLOCRON_CLOUDFLARE_TOKEN"],
			},
			// Read only by holocron's own reusable workflows.
			{
				layer: "ci",
				scope: "org=theholocron",
				repos: ["theholocron/holocron"],
				keys: [
					"HOLOCRON_CODECOV_UPLOAD_TOKEN",
					"HOLOCRON_SENTRY_RELEASE_TOKEN",
					"HOLOCRON_TEMPLATES_TOKEN",
					"HOLOCRON_TURBO_TOKEN",
					"SENTINEL_GITHUB_APP_PRIVATE_KEY",
				],
			},
			// The heartbeats' ping URLs (#2359), one per scheduled workflow, written by `holocron setup` to the `ci` layer's
			// import file. A repository secret: GitHub scopes a secret to a repository or an Environment, never to one
			// workflow, so every workflow of this repo that runs with secrets can read them. Someone with that access could
			// only mask a missed run (a URL accepts a ping and shows nothing), which is why no Environment is used.
			{
				layer: "ci",
				scope: "repo",
				keys: [
					"HOLOCRON_HEARTBEAT_CHECK_TOKENS",
					"HOLOCRON_HEARTBEAT_DOCTOR_TOKENS",
					"HOLOCRON_HEARTBEAT_RECONCILE_PROJECTS",
					"HOLOCRON_HEARTBEAT_SYNC_INCIDENTS",
					"HOLOCRON_HEARTBEAT_SYNC_PRS",
					"HOLOCRON_HEARTBEAT_SYNC_SPECS",
				],
			},
			// The UI folders' browser checks (#3214): one Chromatic project token per component package, read by `test:visual`,
			// and the Cypress Cloud key, read by `test:unit`'s user-flow job. Repository secrets, because only this
			// repository's own workflows read them. Both jobs skip or run unrecorded while a key is blank.
			{
				layer: "ci",
				scope: "repo",
				keys: [
					"HOLOCRON_CHROMATIC_PROJECT_TOKEN_BOOTSTRAP",
					"HOLOCRON_CHROMATIC_PROJECT_TOKEN_DISPLAY",
					"HOLOCRON_CHROMATIC_PROJECT_TOKEN_FORMS",
					"HOLOCRON_CHROMATIC_PROJECT_TOKEN_INTERACTION",
					"HOLOCRON_CHROMATIC_PROJECT_TOKEN_PAGE",
					"HOLOCRON_CYPRESS_RECORD_KEY",
				],
			},
			{
				layer: "ci",
				keys: [
					"HOLOCRON_CHECKLY_TOKEN",
					"HOLOCRON_DEPLOYMENTS_TOKEN",
					"HOLOCRON_DISCORD_BOT_TOKEN",
					"HOLOCRON_OP_SERVICE_ACCOUNT_TOKEN",
					"HOLOCRON_SECRETS_TOKEN",
					"HOLOCRON_USER_SYNC_TOKEN",
					"HOLOCRON_VERCEL_PROTECTION_BYPASS_SECRET",
					"HOLOCRON_VERCEL_TOKEN",
				],
			},
			// The Vercel tokens of the two Sentinel deploys (#2745, #2059): each Environment's own project-scoped token, which
			// takes the place of the repository's `ci` one for the job that names the Environment. The values differ from `ci`'s
			// and from each other (`holocron doctor secrets --shared --strict` is the proof). `holocron sync secrets --env prod`
			// and `--env preview` write them; `doctor secrets --env ci` expects them in these GitHub Environments and reads no
			// 1Password Environment but `ci`'s, because these entries list their `keys`.
			{ layer: "prod", scope: "env=sentinel-production", keys: ["HOLOCRON_VERCEL_TOKEN"] },
			{ layer: "preview", scope: "env=sentinel-preview", keys: ["HOLOCRON_VERCEL_TOKEN"] },
			// The CircleCI token and project slug of the `switch-circleci` job (#3176): secrets of its Environment, so only a
			// job a reviewer approved reads them. `holocron sync secrets --env ci` writes them.
			{ layer: "ci", scope: "env=ci-circleci", keys: ["HOLOCRON_CIRCLECI_TOKEN", "HOLOCRON_CIRCLECI_PROJECT"] },
			// CircleCI project environment variables (#3160), not GitHub secrets: `holocron sync secrets --env ci` writes
			// them, `--to circleci` writes only them. Every job of the CircleCI project reads them, backup jobs of a branch
			// included, so this token is fine-grained with "Commit statuses: read and write" on this repository and nothing else.
			{ layer: "ci", scope: "circleci", keys: ["HOLOCRON_STATUS_TOKEN"] },
		],
	},
	// The `area:<name>` labels (#2430, spec `tech-github-area-labels`): `holocron setup` makes them, `doctor repo` checks
	// them, and `areaLabelsForFiles()` / `areaLabelsForTitle()` (from `@theholocron/cli`) are the one mapping Sentinel and
	// the backfill probe read. `areas` is name to folder patterns (a `!` pattern takes a path out of the area, `docs/**`
	// less `docs/wiki/**`); a path in no area earns none (the root `package.json`, the lockfile, `scripts/`). `scopes` is
	// a title scope (`feat(sentinel)`) to an area, for issues, which have no changed files; a scope it does not name earns
	// nothing, so a topic scope such as `deps` or `monitoring` is left out on purpose. Names only.
	labels: {
		// The kind labels a Type is read from: `epic` is the Epic Type now (#2512, SPEC-0106 section 8), and the stock
		// label is retired from `setup` (kept in the repositories, never deleted).
		kinds: { epic: "Epic" },
		areas: {
			// One area for the five packages `cli`, `astromech`, `datapad`, `dagobah` and `kyber`.
			cli: ["cli/**"],
			sentinel: ["apps/sentinel/**"],
			comlink: ["apps/comlink/**"],
			council: ["apps/council/**"],
			plugins: ["plugins/**"],
			clients: ["clients/**"],
			configs: ["configs/**"],
			utils: ["utils/**"],
			observability: ["observability/**"],
			skills: ["skills/**", ".claude/skills/**"],
			themes: ["themes/**"],
			adapters: ["adapters/**"],
			icons: ["icons/**"],
			components: ["components/**"],
			docs: ["docs/**", "!docs/wiki/**", "fern/**"],
			specs: ["docs/wiki/**", ".notes/**"],
			ci: ["ci/**", ".github/workflows/**"],
			templates: ["templates/**"],
			// The root's own config: this file and its siblings in `.holocron/`, and the files the workspace is built from.
			tooling: [".holocron/**", "holocron.config.ts", "turbo.json", "pnpm-workspace.yaml", "eslint.config.ts"],
		},
		scopes: {
			cli: "cli",
			astromech: "cli",
			datapad: "cli",
			dagobah: "cli",
			kyber: "cli",
			sentinel: "sentinel",
			comlink: "comlink",
			council: "council",
			plugin: "plugins",
			plugins: "plugins",
			github: "plugins",
			linear: "plugins",
			clients: "clients",
			configs: "configs",
			utils: "utils",
			observability: "observability",
			skills: "skills",
			themes: "themes",
			// The design tokens are in `themes/`, so their scopes name that area.
			tokens: "themes",
			"design-tokens": "themes",
			"brand-kit": "themes",
			adapters: "adapters",
			tamagui: "adapters",
			icons: "icons",
			components: "components",
			docs: "docs",
			specs: "specs",
			ci: "ci",
			templates: "templates",
			tooling: "tooling",
		},
	},
	// The saved views of the Issues page (#2733, spec `tech-issue-views`). GitHub has no API for them, so `holocron setup`
	// and `holocron doctor repo` print the settings and a link that opens each search, and a person saves it once.
	// Icon and colour are the names in GitHub's dialog (GitHub does not document the set). `Untyped` and `Bare epics` are left out until their qualifiers are confirmed in the UI (the spec's "unverified" rows).
	views: {
		blocked: {
			name: "Blocked",
			filter: "is:issue state:open is:blocked",
			icon: "alert",
			color: "red",
			visibility: "private",
			description: "Let's unblock these",
		},
		epics: {
			name: "Epics",
			filter: "is:issue state:open type:Epic",
			icon: "rocket",
			color: "purple",
			visibility: "private",
			description: "Each body of work, with its sub-issues",
		},
		"no-epic": {
			name: "No Epic",
			filter: "is:issue state:open no:parent-issue -type:Epic",
			icon: "rocket",
			color: "orange",
			visibility: "private",
			description: "Issues in no epic: attach one, or choose a better one",
		},
		backlog: {
			name: "Backlog",
			filter: "is:issue state:open -is:blocked -type:Epic sort:updated-desc",
			icon: "issue opened",
			color: "blue",
			visibility: "public",
			description: "Open work that is not blocked, newest activity first",
		},
		"ready-to-start": {
			name: "Ready to start",
			filter: "is:issue state:open -is:blocked -type:Epic -linked:pr",
			icon: "zap",
			color: "green",
			visibility: "public",
			description: "Backlog less what already has a pull request",
		},
		"in-flight": {
			name: "In flight",
			filter: "is:issue state:open linked:pr",
			icon: "git pull request",
			color: "green",
			visibility: "public",
			description: "Work with a pull request open",
		},
		mine: {
			name: "Mine",
			filter: "is:issue state:open assignee:@me",
			icon: "person",
			color: "gray",
			visibility: "private",
			description: "Open issues assigned to me",
		},
		blocking: {
			name: "Blocking",
			filter: "is:issue state:open is:blocking",
			icon: "alert",
			color: "red",
			visibility: "public",
			description: "What other work waits on",
		},
		spikes: {
			name: "Spikes",
			filter: "is:issue state:open type:Spike",
			icon: "beaker",
			color: "blue",
			visibility: "public",
			description: "Research waiting to end in a finding",
		},
		"no-project": {
			name: "No Project",
			filter: "is:issue state:open no:project",
			icon: "tools",
			color: "orange",
			visibility: "private",
			description: "Issues on no board: add them to one, or close them",
		},
		"no-pr": {
			name: "No PR",
			filter: "is:issue state:open -linked:pr -type:Epic",
			icon: "git pull request",
			color: "orange",
			visibility: "private",
			description: "Open issues with no linked pull request: start one, or close the issue",
		},
		"no-assignee": {
			name: "No Assignee",
			filter: "is:issue state:open no:assignee",
			icon: "people",
			color: "orange",
			visibility: "private",
			description: "Issues nobody owns: assign them",
		},
		"no-type": {
			name: "No Type",
			filter: "is:issue state:open no:type",
			icon: "tools",
			color: "orange",
			visibility: "private",
			description: "Issues with no Type: give each one",
		},
		"no-label": {
			name: "No Label",
			filter: "is:issue state:open no:label",
			icon: "bookmark",
			color: "orange",
			visibility: "private",
			description: "Issues with no label: label them",
		},
		"no-milestone": {
			name: "No Milestone",
			filter: "is:issue state:open no:milestone",
			icon: "clock",
			color: "orange",
			visibility: "private",
			description: "Issues with no milestone: plan them, or leave them out on purpose",
		},
	},
} satisfies RepoConfig;
