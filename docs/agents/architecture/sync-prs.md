# Keeping pull request posts in step (`sync prs`)

`holocron sync prs` (`commands/sync-prs/`, #2853, spec `tech-discord-notifications-v2` step 3) is the second adapter over
one decision, like `sync roles`: Sentinel's feed and the command both decide what a pull request's post must look like with
`renderPullRequest()`, `pullRequestTag()` and `prKey()`, which live in `cli/cli/src/pull-request-post/` (with the
`PullRequestState` type, `prDescription()` and `ageText()`), are exported from `@theholocron/cli` and imported by
`apps/sentinel/src/actions/pr-feed/`. The CI message, its marker and the CI reader stay in Sentinel.

- **Modules.** `plan-pull-request-post/` (`planPullRequestPost()`, pure: the tag, title, first message and archived state
  against the post, one phrase per fix, a `DiscussionPatch`), `first-message-body/` (the first message's text without its
  `-# sync:` footer, found among the thread's messages), `pull-request-post-expired/` (past `retainDays`),
  `sync-prs/run-sync-prs/` (the orchestration) and `sync-prs/map-in-batches/` (four reads at a time).
- **Comparison.** The age in the summary (`opened 3 days ago`) is taken out of both texts before they are compared, and a
  first message the provider cut to Discord's limit (ending in `…`) is not a difference, so a second run changes nothing. A
  first message not among the messages read (a thread longer than one read of 100) leaves the text alone.
- **Provider methods.** `Source.readPullRequestState(number, repo?, required?)` (GitHub:
  `plugins/holocron-plugin-github/src/capabilities/pull-request-state.ts`, three reads for an open pull request, one for a
  closed one, `undefined` for a 404; the CI is the aggregate's, or with `required` the required checks') and the optional
  `Notifications.listDiscussions(channel)` and `deleteDiscussion(channel, key)`. `DiscussionPost.duplicates` carries the
  extra posts of a key, so no second read of the forum is made. Discord's `deleteDiscussion` reads the thread's messages
  and deletes only when every one is a bot's or a webhook's and fewer than a full read came back; otherwise it returns
  `false`, which the command reports as kept.
- **Tag set back.** Discord never sets a pull request's state (spec decision), so a hand-changed tag is corrected, and the
  row says `tag set back to <tag> (was <other>)`. A post's first message is rewritten whatever replies it has (the feed does
  the same on every event); only deleting is guarded by replies.
- **Scope.** Only posts whose key starts with this repository's `owner/repo#` are read. A post already archived with its final
  tag is not looked up, unless `retainDays` is set.
- **Task.** `sync-prs` (registry, `ci/workflows/sync-prs.yml`, the thin caller template). **This repo does not list it in `tasks:` yet and declares no heartbeat**:
  Sentinel's config check reads the deployed registry, so listing a new task fails `validate:config` until a deploy knows it,
  and a heartbeat needs a person to create its ping URL. The follow-up that lists it in `tasks:` (after a Sentinel deploy that
  knows the task) also adds the `SCHEDULED_TASKS` row and the `vercel.json` cron in the same change; until then the task runs
  from its own `schedule` and `workflow_dispatch` only.
- **Not verified live.** The command against a real forum and repository, and the quota of a run in a repository with many
  open pull requests.
