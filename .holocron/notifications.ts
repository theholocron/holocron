import type { NotificationsLayout } from "@theholocron/cli";

import org from "./org.js";

// The Holocron Discord server layout: `holocron setup notifications` applies it and Sentinel's role sync reads it.
// `holocron.config.ts` keeps the provider entry (`guildId`); the loader puts this default export on its `layout`.
// The package import is type-only on purpose: Sentinel evaluates this file from the default branch, so it pulls in no
// runtime code from a package. The one sibling import is `./org.js`, plain data: Sentinel fetches the whole
// `.holocron/` tree and writes it with its relative paths, so the zone is spelled once, there (`.holocron/org.ts`).
const { domain } = org;

export default {
	// Who can read the HOLOCRON_NOTIFY_* organization secrets (the webhook URLs and role ids): these two repositories
	// only, never every repository. `.github` goes when its callers are retired. Setup refuses to write them without it.
	readers: ["theholocron/holocron", "theholocron/.github"],
	// Build apps/comlink first (`pnpm --filter @theholocron/comlink run build`); setup deploys it here.
	// `projects` lists every Sentry project whose issues reach #errors; add a slug, then run `setup notifications`.
	// `sources` are the other vendors whose signed webhook the relay carries; setup makes each webhook at the vendor and
	// hands the Worker its secret (#2465). Cloudflare is this repo's `dns` provider. Vercel is not its `deployment`
	// provider (that is Cloudflare, and `deployment` holds one), so the source names `provider: "vercel"` and setup loads
	// the plugin with the options of `apps/sentinel`, the one Vercel project (#2519); only a build failure is relayed
	// (`deployment.error`), for Sentinel's project, whose id is `vercel-project` in `apps/sentinel/holocron.config.ts`
	// (a test keeps them equal). GitHub's Dependabot alerts come through a webhook it makes with the admin token (#2531).
	// Doppler is no longer used and Clerk is not. Add the id and a channel's `feeds.relay` to take another.
	relay: {
		host: `comlink.${domain}`,
		errors: { projects: ["holocron-cli", "holocron"] },
		sources: {
			cloudflare: { capability: "dns", events: ["incident_alert", "universal_ssl_event_type"] },
			vercel: {
				capability: "deployment",
				provider: "vercel",
				events: ["deployment.error"],
				scope: ["prj_VyAhqahUbk1O3wzBhhQTzrwF5cWV"],
			},
			// A webhook on this repository for Dependabot's security alerts (#2531); the admin token needs Webhooks: write.
			dependabot: { capability: "source", scope: ["theholocron/holocron"], events: ["dependabot_alert"] },
		},
	},
	// Every webhook wears the Holocron mark. PNG, because that is what Discord accepts.
	webhookAvatar: ".holocron/media/webhook-avatar.png",
	// The rest of the Octicons `git-*` set (MIT, notice in `.holocron/media/emoji/LICENSE`), made on the server for
	// anyone to use; no reaction names them (#2412). The `prs` forum's own three are made through its reactions below.
	emojis: [
		{ emoji: ":git_branch_check:", image: ".holocron/media/emoji/git_branch_check.png" },
		{ emoji: ":git_commit:", image: ".holocron/media/emoji/git_commit.png" },
		{ emoji: ":git_compare:", image: ".holocron/media/emoji/git_compare.png" },
		{ emoji: ":git_merge_queue:", image: ".holocron/media/emoji/git_merge_queue.png" },
		{ emoji: ":git_pull_request_closed:", image: ".holocron/media/emoji/git_pull_request_closed.png" },
		{ emoji: ":git_pull_request_draft:", image: ".holocron/media/emoji/git_pull_request_draft.png" },
		{ emoji: ":git_pull_request_agent:", image: ".holocron/media/emoji/git_pull_request_agent.png" },
		{ emoji: ":git_draft_agent:", image: ".holocron/media/emoji/git_draft_agent.png" },
		{ emoji: ":git_closed_agent:", image: ".holocron/media/emoji/git_closed_agent.png" },
		{ emoji: ":git_merge_agent:", image: ".holocron/media/emoji/git_merge_agent.png" },
		{ emoji: ":git_merge_queue_agent:", image: ".holocron/media/emoji/git_merge_queue_agent.png" },
		{ emoji: ":git_pull_request_locked:", image: ".holocron/media/emoji/git_pull_request_locked.png" },
		{ emoji: ":git_pull_request_unlisted:", image: ".holocron/media/emoji/git_pull_request_unlisted.png" },
	],
	// Where a full `holocron doctor notifications` run leaves its one visible test post.
	testChannel: "holonet",
	// Keep ordinary members from pinging the whole server, and from adding emoji, stickers, sounds or
	// events (the permissions Discord's "disable risky permissions for @everyone" prompt flags).
	everyone: { deny: ["MentionEveryone", "CreateGuildExpressions", "CreateEvents"] },
	// The bot's own page in the developer portal. These match what is set there today. There is no
	// `install`: Discord only allows an install link on a public bot, and this one is private.
	application: {
		description:
			"The messenger for The Holocron. It posts releases, deploys, repo syncs and alerts from GitHub Actions into the right channel. It also sets up the server's channels, webhooks and roles so a new community starts from a known layout, and keeps maintainer roles in step with the GitHub team.",
		tags: ["automation", "notifications", "devops", "developer tools", "github"],
		termsUrl: "https://docs.theholocron.dev/holocron/legal/terms/",
		privacyUrl: "https://docs.theholocron.dev/holocron/legal/privacy/",
		// Members lists who is in the server, which `sync-roles` needs to find who holds a role. Message content
		// lets the bot read message text and embeds, which `sync releases` (it looks for its marker in a post)
		// and `cleanup embeds` need.
		intents: { members: true, messageContent: true },
	},
	// Where `link account` signs members in: Sentinel when it answers, otherwise this machine.
	links: { hostedUrl: `https://sentinel.${domain}` },
	categories: [
		{
			name: "START HERE",
			// Read-only for everyone: these channels are posted to by the bot and by owners.
			access: { post: [] },
			channels: [
				{ name: "welcome", topic: "What this server is and how to get help", webhook: true },
				{ name: "rules", topic: "How we treat each other here", webhook: true },
			],
		},
		{
			name: "ALERTS",
			// Webhooks and the bot post here; nobody needs to.
			access: { post: [] },
			channels: [
				{
					name: "alerts",
					topic: "Anything that needs a human: failed runs, PRs to merge by hand",
					webhook: true,
					// Cloudflare's incident and certificate alerts, Sentinel's failed Vercel builds and GitHub's Dependabot alerts arrive
					// through the Comlink relay, each by a webhook of its own.
					feeds: { relay: { cloudflare: true, vercel: true, dependabot: true } },
				},
				// Sentry's alerts arrive through the Comlink relay (the `relay` below), which posts through a webhook of
				// its own ("Sentry") whose URL goes straight to the Worker.
				{
					name: "errors",
					topic: "Errors from Sentinel and Sentry",
					webhook: true,
					feeds: { errors: true },
				},
				// Checkly posts here through a webhook of its own ("Checkly"), whose URL goes straight to Checkly. It
				// adopts the alert channel named "Message to #uptime" and subscribes every check on the account.
				{
					name: "uptime",
					topic: "Monitoring up/down",
					webhook: true,
					// The Checkly plugin carries its own icon (its CDN first, then an embedded copy) for that webhook in
					// Discord's Integrations list, so no picture is named here.
					feeds: { monitoring: true },
				},
				// A forum: one post for each incident on the status page, kept by `holocron sync incidents` (#2366, spec
				// tech-incidents-to-discord). The tag is the incident's status; only the bot and members who can manage
				// threads change it. `feeds.incidents` names the status page (`.holocron/monitoring.ts`).
				{
					name: "incidents",
					kind: "forum",
					// Only the bot starts a post (Send Messages is what starts one in a forum); members can still reply in a
					// post (Send Messages in Threads) and react.
					access: { post: [] },
					topic: "One post for each status page incident, tagged with its status and kept up to date. Updates are appended; comment on the status page, not here.",
					tags: [
						{ name: "investigating", emoji: "🔍", moderated: true },
						{ name: "identified", emoji: "🎯", moderated: true },
						{ name: "monitoring", emoji: "👀", moderated: true },
						{ name: "resolved", emoji: "✅", moderated: true },
						{ name: "maintenance", emoji: "🛠️", moderated: true },
					],
					// One default reaction (Discord takes one per forum); the bot adds the starters to the first message of each
					// post, so an incident opens with "seen", "thanks" and a question to hand.
					defaultReaction: "👀",
					starterReactions: ["👀", "👍", "❓"],
					feeds: { incidents: "The Holocron" },
				},
			],
		},
		{
			name: "AUTOMATION",
			access: { post: [] },
			channels: [
				{ name: "releases", topic: "Each lockstep release across the org", webhook: true },
				{
					name: "deploys",
					topic: "Sentinel and Vercel deploys, Preview Check results",
					webhook: true,
				},
				{ name: "sync", topic: "Repo-sync PRs and template pushes", webhook: true },
				// One line for each command an agent runs from the CLI (spec tech-discord-notifications-v2, step 6): the
				// `notifications.commandLog` setting says whose runs are posted.
				// `handOff` also writes the URL to `.holocron/.private/.credentials` as HOLOCRON_NOTIFY_WEBHOOK_AGENT_LOG: import
				// that file into the `theholocron/holocron - agent` 1Password Environment (the CLI there posts through it).
				{
					name: "agent-log",
					topic: "What the agents run from the CLI",
					webhook: { handOff: true },
				},
			],
		},
		{
			name: "STAFF",
			// Hidden from everyone but gatekeepers (and server administrators, whom Discord never hides
			// anything from). Discord's own community notices land here.
			access: { view: ["gatekeepers"] },
			channels: [
				{
					name: "community-updates",
					topic: "Notices from Discord about the server (staff only)",
				},
			],
		},
		{
			name: "BUILD",
			channels: [
				{ name: "dev", topic: "Day-to-day building talk" },
				// A forum: one post for each ADR and spec, made from the file by `holocron sync specs`
				// (tech-specs-discussion-threads, #1535), titled with the document's own title. A post's tag is the file's status; only the
				// bot and members who can manage threads (gatekeepers) can change a tag, and the sync turns a change into a
				// pull request. Half-formed ideas belong here too, as posts of their own.
				{
					name: "ideas",
					kind: "forum",
					topic: "One post for each ADR and spec, tagged with its status. Gatekeepers change a tag to change the status. Half-formed ideas and things to spec later start here too.",
					// Discord takes one default reaction per forum; the rest are added by the bot to the first message of each
					// post `sync specs` makes, so every ADR and spec opens with approve, disapprove and question to hand.
					defaultReaction: "👍",
					starterReactions: ["👍", "👎", "❓"],
					tags: [
						{ name: "draft", emoji: "✏️", moderated: true },
						{ name: "proposed", emoji: "💬", moderated: true },
						{ name: "accepted", emoji: "✅", moderated: true },
						{ name: "rejected", emoji: "❌", moderated: true },
						{ name: "deprecated", emoji: "🗑️", moderated: true },
						{ name: "archived", emoji: "📦", moderated: true },
						{ name: "superseded", emoji: "♻️", moderated: true },
						// Set by the spec-on-pull-request workflow when a pull request closes unmerged (#1653); never a file status.
						{ name: "withdrawn", emoji: "🔕", moderated: true },
					],
				},
				// A forum: one post for each pull request, kept by Sentinel (spec tech-sentinel-pr-feed, #1738). The tag is the
				// pull request's state; only the bot and members who can manage threads change it.
				{
					name: "prs",
					kind: "forum",
					topic: "One post for each pull request, tagged with its state and kept up to date. Open the post to follow the review; comment on GitHub, not here.",
					tags: [
						{ name: "draft", emoji: ":git_pull_request_draft:", moderated: true },
						{ name: "conflicts", emoji: "❌", moderated: true },
						{ name: "failing", emoji: "❌", moderated: true },
						{ name: "changes requested", emoji: ":git_compare:", moderated: true },
						{ name: "ready", emoji: ":git_branch_check:", moderated: true },
						{ name: "in review", emoji: ":git_branch:", moderated: true },
						{ name: "merged", emoji: ":git_merge:", moderated: true },
						{ name: "closed", emoji: ":git_pull_request_closed:", moderated: true },
					],
					// One default reaction (Discord takes one per forum); the bot adds the starters to the first message of each
					// post. Unicode has no branch or merge glyph, so these are server emoji (#2412): Octicons (MIT, notice in
					// `.holocron/media/emoji/LICENSE`). `setup notifications` makes each from its `image` when the server has none.
					defaultReaction: {
						emoji: ":git_pull_request:",
						image: ".holocron/media/emoji/git_pull_request.png",
					},
					starterReactions: [
						"👍",
						"👎",
						"❓",
						{ emoji: ":git_merge:", image: ".holocron/media/emoji/git_merge.png" },
						{ emoji: ":git_branch:", image: ".holocron/media/emoji/git_branch.png" },
					],
					// An idle post leaves the forum's list after an hour (Discord's shortest); a merged or closed one is archived at once.
					autoArchiveMinutes: 60,
					feeds: { prs: true },
				},
				// The test channel: the doctor's own test post is left here, never in a real channel.
				{
					name: "holonet",
					topic: "Test posts from Holonet; safe to ignore or delete",
					webhook: true,
				},
			],
		},
	],
	// What a new member sees on joining.
	welcome: {
		description: "Where the Holocron is built: tools, automation and the people who ship them.",
		channels: [
			{ channel: "rules", description: "How we treat each other", emoji: "📜" },
			{ channel: "dev", description: "Day-to-day building talk", emoji: "🛠️" },
			{ channel: "ideas", description: "Half-formed ideas and things to spec", emoji: "💡" },
			{ channel: "releases", description: "Each release, as it ships", emoji: "🚀" },
			{ channel: "deploys", description: "Deploys and preview checks", emoji: "📦" },
		],
	},
	// Pinned at the top of #welcome and #rules. The layout is the whole set of messages the bot has pinned in a channel, so
	// editing this text (or the file a message names) replaces the pinned message on the next `holocron setup notifications`.
	pinned: [
		{
			channel: "welcome",
			content: [
				"**Welcome to The Holocron** 🌌",
				"",
				"This is where the Holocron is built: tools, automation and the people who ship them. It is all open source at <https://github.com/theholocron>.",
				"",
				"**Where to start**",
				"📜 #rules: how we treat each other. Read this first.",
				"🛠️ #dev: day-to-day building talk",
				"💡 #ideas: half-formed ideas and things to spec later",
				"🚀 #releases and 📦 #deploys: what shipped, as it ships",
				"",
				"**Getting help**",
				"Ask in #dev. For a bug or a feature request, open an issue at <https://github.com/theholocron/holocron/issues> so it does not get lost. The docs are at <https://docs.theholocron.dev/holocron/>.",
				"",
				"**About the bot**",
				"Holonet posts releases, deploys and repo syncs from GitHub Actions into the channels above. It does not read or store your messages: <https://docs.theholocron.dev/holocron/legal/privacy/>",
				"",
				"The maintainers hold the gatekeepers role.",
			].join("\n"),
		},
		// The rules live in .holocron/pinned/rules.md; `setup notifications` pins whatever it says.
		{ channel: "rules", file: ".holocron/pinned/rules.md" },
	],
	// The questions a new member answers. Not switched on: Discord needs at least 7 default channels,
	// 5 of them open for members to post in, and the server has fewer discussion channels than that.
	onboarding: {
		defaultChannels: ["welcome", "rules", "dev", "ideas", "releases", "deploys"],
		prompts: [
			{
				title: "What brings you here?",
				options: [
					{
						title: "Building with Holocron",
						description: "Shows the dev and ideas channels",
						emoji: "🛠️",
						channels: ["dev", "ideas"],
					},
					{
						title: "Following releases",
						description: "Shows the releases and deploys channels",
						emoji: "🚀",
						channels: ["releases", "deploys"],
					},
				],
			},
		],
	},
	// The server itself. Community features need the rules and updates channels, a verification of
	// at least low, and the content filter on all members.
	server: {
		verification: "medium",
		defaultNotifications: "mentions",
		contentFilter: "all",
		systemChannel: "welcome",
		rulesChannel: "rules",
		updatesChannel: "community-updates",
		community: true,
		locale: "en-US",
	},
	roles: [
		{
			name: "gatekeepers",
			mentionable: true,
			color: "#f0b232",
			hoist: true,
			// Kept equal to the GitHub team of the same name by `holocron sync roles`.
			team: "gatekeepers",
			// Everything a member can do, and nothing more: the bot can only grant what it holds itself.
			// Manage Threads is what lets a gatekeeper change the status tag of a spec's post in #ideas.
			permissions: [
				"ViewChannel",
				"SendMessages",
				"ReadMessageHistory",
				"AddReactions",
				"EmbedLinks",
				"AttachFiles",
				"UseExternalEmojis",
				"ManageThreads",
			],
			secret: "HOLOCRON_NOTIFY_ALERT_ROLE",
		},
	],
} satisfies NotificationsLayout;
