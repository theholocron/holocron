---
id: SPEC-0121
status: proposed
issue: theholocron/holocron#2847
blocked-by: []
related:
  - theholocron/holocron#1738
  - theholocron/holocron#1535
  - theholocron/holocron#2366
  - theholocron/holocron#2777
  - theholocron/holocron#2816
discussion:
  url: https://discord.com/channels/1303969001822486568/1577546828436733952
---

# Discord notifications v2

## Problem

The Discord server is where the work is seen, and several of its posts are noisier or thinner than they should be: a
GitHub preview card under every link, a CI message that is not tied to the failing job, a post tag called `waiting` for a
pull request that is waiting for review, a release post with no word on what shipped, no sign of whether the packages
reached npm, a deploy post that does not link what was deployed, no record of what the agents run from the CLI, and no way to watch a run as it happens (#521).

#2847 collects these as a checklist. This spec turns each line into a decision and a rollout step. It changes no code.

## Decided

- **One epic, one sub-issue per rollout step**, each its own pull request in one stack, spec first. A step ships alone and
  leaves the server working.
- **GitHub owns the state of a pull request.** Discord shows it. A tag a person changes by hand is put back, not obeyed
  (step 3).
- **Nothing here posts a secret, a command's argument values or a message's text.** Rows and posts name commands, counts,
  states and links.
- **A notification problem never fails the thing it reports on.** Every post is best effort with a short timeout.
- **No link card in any post the bot or a workflow makes.** Done (see below); nothing in this epic may bring one back.

## What is already done

Marked done on the ticket by the owner on 2026-12-02, with what backs each line:

| Checklist line                           | State                                                                                                                                                                                                                                                          |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Disable all GitHub expansion (two lines) | Done. New posts carry the suppress-embeds flag (#2820), `holocron cleanup embeds` hid about 1,490 existing previews in `#alerts`, `#releases`, `#deploys` and `#sync` (#2824, #2842, #2846), and the `#prs` and incident forums already suppress them (#1926). |
| npm emails in the release thread         | Done. The release thread lists each package with its npm link (`sync releases`, #2777).                                                                                                                                                                        |
| Are we writing our own CI message        | Yes: `renderCiMessage()` in Sentinel's PR feed posts one line per verdict and lists only the checks that failed. The direct link to the failed job and the logs are missing (step 1).                                                                          |

## Rollout steps

### 1. The CI message names the failed jobs, with links

Today's message is `❌ CI failed on <sha> (<run>)`, then one line per failed check run (every failed run but Sentinel's
own, required or not) linking the check run, and a link to the list of every expected check. The change:

- Each failed line links the failed **job** (`job.html_url`) when the check run is an Actions job, and names the failed
  step when the API says which. A check that is not an Actions job (Codecov, say) keeps the link to its own check run.
- The "every expected check" link goes (it is the noise the issue names). The run link stays.
- A **logs link** is added when the run's logs are in Axiom: the CLI's log lines carry `github_run_id` in CI (added by this
  step), and the link is an Axiom query on that id. With no Axiom dataset configured the line is left out; it is never
  guessed.
- At most five failed jobs are listed, then `and N more`, as today.

### 2. `waiting` becomes `in review`, and a closed post leaves the list

- The tag `waiting` is renamed `in review` (`PR_FEED_TAGS`, `pullRequestTag()`, the layout, `doctor notifications`, the
  docs). The rule is unchanged: `in review` is the fallback when no earlier tag applies. The order is merged, closed,
  draft, conflicts, failing, changes requested, `ready` (approved and CI passing), then `in review`. So `in review` also
  covers an approved pull request whose checks are still pending and one whose mergeability GitHub has not computed yet;
  both become `ready` or `conflicts` on the next event.
- `setup notifications` makes the new tag and never deletes the old one (its rule), so `doctor notifications` reports the
  old `waiting` tag as an information row until a person deletes it. The feed re-tags a post on its next event.
- A merged or closed pull request's post is locked and archived (it already is). The forum's `defaultAutoArchiveDuration`
  becomes the shortest Discord allows so an idle post leaves the list on its own, and `feeds.prs.retainDays` (off by
  default) deletes a closed post that many days after it closed, unless a person wrote in it (the same rule as `sync prs`).
  Deleting is opt-in because it loses the thread.
- Whether Discord hides an archived post from the forum's default view was not documented. Checked on the live server on
  2026-12-03: a pull request closed and its post archived and locked (the throwaway #2879) is **not shown** in the forum's
  default view. So archiving is enough for a closed post to leave the list, and `retainDays` stays off.

### 3. `sync prs`: the statuses stay in step, both ways

GitHub to Discord is event-driven (Sentinel's feed). A missed delivery, a Sentinel outage or a hand edit leaves a post
wrong until the next event. `holocron sync prs [--dry-run] [--yes]` reads every open pull request and the posts of the PR
forum, puts each post's tag, title and first message right and archives the posts of closed pull requests. It is
idempotent, never deletes a post that has a person's replies, never creates a post (a pull request with no post is left
to the feed, so a sync and a feed event cannot both create one), and reports each fix as a row. A post the feed updates
between the sync's read and its write can be set back to the older state; the next feed event or run (every 15 minutes)
puts it right, which is why the run is idempotent and not locked.

"And back" is decided as: **Discord does not set a pull request's state.** A pull request is open, draft, merged or
closed on GitHub, and a tag on a post is a view of it. A tag a person changes is corrected by the next feed event and by
`sync prs`, and the row says so. What a person can still do in Discord is read and discuss. Reasons: GitHub has no
meaning for `in review` or `conflicts` that a tag could set, and an edit that wins one way and loses the other would flap.
The `sync prs` task (`ci/workflows/sync-prs.yml`, every 15 minutes, Sentinel dispatches it like `sync-incidents`) closes
the loop without a second direction. The board's status already follows the pull request (#2388).

### 4. The release announcement says what shipped

The announcement gains a short summary: up to eight lines of the release's changes, newest first, each a conventional
commit subject with its ticket links (`[#123](url)`), read from the git history between the two release tags. A line
without a ticket still shows. The message stays under Discord's 2,000 characters and the cut is on a line, never inside
a link. The marker stays last, so a rerun still finds it.

### 5. The deploy post links what was deployed

`platform.notifications.yml` posts "<workflow> succeeded" with a link to the run. It also reads the deployment the run
created (`GET /repos/{repo}/deployments?sha=...`, then its newest status) and adds the **environment URL** (the preview
or the production domain) when there is one, wrapped in `<...>` so no card is drawn. A deploy with no deployment record
posts as it does today. The workflow run does not name its deployment, so the link is the newest successful deployment of
that commit; a commit deployed to two environments gets the newer one's link. The job needs `deployments: read` (the
workflow's default is `permissions: {}`), granted on that job alone.

### 6. Every command run is recorded, tagged by who ran it

The problem: "I want to know when and what the agents are calling from the CLI."

- **What is recorded:** the command path (`sync specs`, `start work`), the **names** of the flags given (never their values,
  never positionals), the repository, the exit code, the duration, and who ran it: `agent` or `human`, with the agent's
  name when known.
- **Who ran it:** a label from the environment, not proof: anyone can set these variables, so the record is unverified
  metadata for finding agent runs, not an audit of identity. `agent` when `HOLOCRON_ENVIRONMENT=agent` (the `start agent` launcher sets it) or a known agent
  variable is present (`CLAUDECODE`, `CODEX_SANDBOX`, `GEMINI_CLI`); otherwise `human`. One function, `detectActor()`,
  in the CLI's observability folder, tested with each variable.
- **Axiom:** every run, human or agent, except the ones left out on purpose (CI, tests, `--help` and `--version`, and
  the short list of commands that run on every prompt or are the log's own), is one structured log event (`event: "command_run"`) through the CLI's existing
  logger, which ships to the Axiom dataset when it is configured. The logger is flushed before the CLI exits, so the event is
  not lost to the exit.
- **Discord:** only `agent` runs are posted (one webhook call to each configured notifications provider, which is one in
  practice), to a new text channel `#agent-log` in the AUTOMATION category
  (`webhook: true`, layout and `HOLOCRON_NOTIFY_WEBHOOK_AGENT_LOG`). Human runs are not posted: they would bury the
  agent's. `notifications.commandLog: "agents" | "all" | "off"` in the config sets it, default `agents`.
- **Failure and speed:** the whole notification path (reading the config and the setting, loading the plugins, the
  webhook call) has one two second deadline, started when the command ends; whatever is not done by then is dropped. A missing webhook (the `agent` layer holds only the names its environment
  lists) skips silently. A failure never changes the exit code or the output.
- **Not recorded:** values of any flag, environment variable values, paths outside the repository, message text.
- **Who sees it:** the post names the repository, and `#agent-log` is visible to whoever sees the AUTOMATION category. If a
  private repository's name must stay out of the server, restrict the channel's visibility by hand; the layout does not
  set permissions.

### 7. A command's output streams to a thread (#521)

Step 6 records that a command ran. This step lets a person watch one run as it happens, from a phone: each `holocron`
command can open a Discord thread and post its progress there.

- **Opt in, off by default.** `notifications.commandThreads: "off" | "agents" | "all"` (default `off`), next to
  `commandLog` and with the same check of who ran it (`detectActor()`), so it can be turned on for agent runs only.
- **The thread:** opened in `#agent-log` when the command starts, named `holocron <command> — <timestamp>`. The command's
  structured log lines (the logger's `info` and above, not the raw console) are posted to it as it runs, batched so a
  chatty command stays under Discord's rate limit. When it ends, the last post is its status and exit code.
- **Same rules as step 6:** names and numbers, never a flag's value, a secret or a message's text; the logger's own
  redaction applies. A missing webhook or an unreachable Discord is silent and never changes the exit code or the output;
  the whole thing is bounded by a deadline at the end of the command.
- **Depends on** the shared logger (#454, done) and on the plugin's thread methods (`startThread`, `postToThread`, from
  `sync releases`). Step 6's record becomes the thread's last line when both are on, so one run is one post, not two.
- **Not verified live.** Streaming needs a real server to judge the batching.

## What changed during the build

The rollout followed the design, with these differences. Each is also in its pull request.

- **Step 1 (CI message).** The logs link is built from `HOLOCRON_AXIOM_ORG` and the CLI's dataset (`SENTINEL_CI_LOGS_DATASET` as an
  override, else `HOLOCRON_AXIOM_DATASET`, else `holocron`; no setting is needed). It is not Sentinel's own dataset: the
  run id is written by the CLI's logger in CI, and the CLI ships to its own dataset. With the organization unset there is
  no link. The run id (`github_run_id`) is now bound by the logger in CI, which answers the open
  question about it.
- **Step 2 (tag and archive).** In its pull request (the step 2 branch, not this spec's), `autoArchiveMinutes` (60) is set
  on the PR forum, and `feeds.prs.retainDays` is declared and validated; it acts only in step 3's pull request. This
  spec's own branch carries neither.
- **Step 3 (`sync prs`).** The tag, render and key functions moved from Sentinel into the CLI so the feed and the command
  share one definition. An open pull request costs three GitHub reads per run (the pull request, its reviews and its head
  commit's checks), four at a time; a closed one costs one. The `sync-prs` task is not listed in this repository's `tasks:`
  yet, so its Sentinel dispatch row and cron are left out: they come in the same change that lists the task, after a Sentinel
  deploy that knows it.
- **Step 4 (release blurb).** The changes are read from local git (`git log` between the two tags, with the issue references
  of each commit) and not from the GitHub release body. The release job already has the full history, and no token or request
  is needed.
- **Step 5 (deploy link).** The preview deploys, the docs deploy and the Cloudflare previews get a link. The Sentinel
  production deploy does not, because its job names no environment URL.
- **Step 6 (command record).** The post is made when the command ends, not when it starts, so the plugin loader is built only
  when a post is due. The deadline is meant to cover the whole path (see the rule above); the first build bounded only
  the plugin load and the webhook call, and the setting's config read was outside it. The pull request for step 6 is
  changed to match.

## Follow-ups that need a person

- Run `holocron setup notifications` (makes `#agent-log` and `HOLOCRON_NOTIFY_WEBHOOK_AGENT_LOG`), then add that name to the
  `agent` Environment in 1Password.
- Delete the old `waiting` tag by hand once the forum has `in review`.
- After a Sentinel deploy that knows the task: list `sync-prs` in `tasks:`, add its dispatch row and cron, and create its
  heartbeat.
- Give the Sentinel production deploy an environment URL so the deploys channel can link it.
- Decide whether `#agent-log` should be hidden from members who cannot see every repository it names.

## Not doing

- No Discord to GitHub write path for pull request state (decided in step 4).
- No per-command post for human runs by default.
- No change to the Comlink relay's embeds: they are structured on purpose.

## Open questions

- The name `#agent-log`: the owner can rename it in the layout without a code change.

## Tests and gates

Every step ships tests for each branch it adds (patch coverage is checked by Codecov and counts branches), the docs for
what it adds, doc comments on every exported member (the `documentation` flag), a Sentinel bundle under its size guard,
and prose that passes the inclusive-language check (`lint:language`). Steps that touch Discord are tested against fakes;
the live effect of each is listed under "Not verified" in its pull request.
