---
status: proposed
issue: theholocron/holocron#2847
blocked-by: []
related:
  - theholocron/holocron#1738
  - theholocron/holocron#1535
  - theholocron/holocron#2366
  - theholocron/holocron#2777
  - theholocron/holocron#2816
---

# Discord notifications v2

## Problem

The Discord server is where the work is seen, and several of its posts are noisier or thinner than they should be: a
GitHub preview card under every link, a CI message that is not tied to the failing job, a post tag called `waiting` for a
pull request that is waiting for review, a release post with no word on what shipped, no sign of whether the packages
reached npm, a deploy post that does not link what was deployed, and no record of what the agents run from the CLI.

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

Today's message is `❌ CI failed on <sha> (<run>)`, then one line per failed required check linking the check run, and a
link to the list of every expected check. The change:

- Each failed line links the failed **job** (`job.html_url`), and names the failed step when the API says which.
- The "every expected check" link goes (it is the noise the issue names). The run link stays.
- A **logs link** is added when the run's logs are in Axiom: the CLI's log lines carry `github_run_id` in CI (added by this
  step), and the link is an Axiom query on that id. With no Axiom dataset configured the line is left out; it is never
  guessed.
- At most five failed jobs are listed, then `and N more`, as today.

### 2. `waiting` becomes `in review`, and a closed post leaves the list

- The tag `waiting` is renamed `in review` (`PR_FEED_TAGS`, `pullRequestTag()`, the layout, `doctor notifications`, the
  docs). The rule is unchanged: a pull request nobody has approved or asked to change, with no failing check.
- `setup notifications` makes the new tag and never deletes the old one (its rule), so `doctor notifications` reports the
  old `waiting` tag as an information row until a person deletes it. The feed re-tags a post on its next event.
- A merged or closed pull request's post is locked and archived (it already is). The forum's `defaultAutoArchiveDuration`
  becomes the shortest Discord allows so an idle post leaves the list on its own, and `feeds.prs.retainDays` (off by
  default) deletes a closed post that many days after it closed. Deleting is opt-in because it loses the thread.
- Whether Discord hides an archived post from the forum's default view is not documented. This step checks it on the live
  server first and records the answer in this spec before it changes the default.

### 3. `sync prs`: the statuses stay in step, both ways

GitHub to Discord is event-driven (Sentinel's feed). A missed delivery, a Sentinel outage or a hand edit leaves a post
wrong until the next event. `holocron sync prs [--dry-run] [--yes]` reads every open pull request and the posts of the PR
forum, puts each post's tag, title and first message right and archives the posts of closed pull requests. It is
idempotent, never deletes a post that has a person's replies, and reports each fix as a row.

"And back" is decided as: **Discord does not set a pull request's state.** A pull request is open, draft, merged or
closed on GitHub, and a tag on a post is a view of it. A tag a person changes is corrected by the next feed event and by
`sync prs`, and the row says so. What a person can still do in Discord is read and discuss. Reasons: GitHub has no
meaning for `in review` or `conflicts` that a tag could set, and an edit that wins one way and loses the other would flap.
The `sync prs` task (`ci/workflows/sync-prs.yml`, every 15 minutes, Sentinel dispatches it like `sync-incidents`) closes
the loop without a second direction. The board's status already follows the pull request (#2388).

### 4. The release announcement says what shipped

The announcement gains a short summary: up to eight lines of the release's changes, newest first, each a conventional
commit subject with its ticket links (`[#123](url)`), read from the GitHub release body the release job wrote. A line
without a ticket still shows. The message stays under Discord's 2,000 characters and the cut is on a line, never inside
a link. The marker stays last, so a rerun still finds it.

### 5. The deploy post links what was deployed

`platform.notifications.yml` posts "<workflow> succeeded" with a link to the run. It also reads the deployment the run
created (`GET /repos/{repo}/deployments?sha=...`, then its newest status) and adds the **environment URL** (the preview
or the production domain) when there is one, wrapped in `<...>` so no card is drawn. A deploy with no deployment record
posts as it does today.

### 6. Every command run is recorded, tagged by who ran it

The problem: "I want to know when and what the agents are calling from the CLI."

- **What is recorded:** the command path (`sync specs`, `start work`), the **names** of the flags given (never their values,
  never positionals), the repository, the exit code, the duration, and who ran it: `agent` or `human`, with the agent's
  name when known.
- **Who ran it:** `agent` when `HOLOCRON_ENVIRONMENT=agent` (the `start agent` launcher sets it) or a known agent
  variable is present (`CLAUDECODE`, `CODEX_SANDBOX`, `GEMINI_CLI`); otherwise `human`. One function, `detectActor()`,
  in the CLI's observability folder, tested with each variable.
- **Axiom:** every run, human or agent, is one structured log event (`event: "command_run"`) through the CLI's existing
  logger, which already ships to the Axiom dataset when it is configured.
- **Discord:** only `agent` runs are posted, to a new text channel `#agent-log` in the AUTOMATION category
  (`webhook: true`, layout and `HOLOCRON_NOTIFY_WEBHOOK_AGENT_LOG`). Human runs are not posted: they would bury the
  agent's. `notifications.commandLog: "agents" | "all" | "off"` in the config sets it, default `agents`.
- **Failure and speed:** the post is one webhook call with a two second timeout started when the command starts and
  awaited, up to that timeout, when it ends. A missing webhook (the `agent` layer holds only the names its environment
  lists) skips silently. A failure never changes the exit code or the output.
- **Not recorded:** values of any flag, environment variable values, paths outside the repository, message text.

## What changed during the build

The rollout followed the design, with these differences. Each is also in its pull request.

- **Step 1 (CI message).** The logs link is built from `HOLOCRON_AXIOM_ORG` and a new setting, `SENTINEL_CI_LOGS_DATASET`. It is
  not Sentinel's own dataset: the run id is written by the CLI's logger in CI, and the CLI ships to its own dataset. With
  either value unset there is no link. The run id (`github_run_id`) is now bound by the logger in CI, which answers the open
  question about it.
- **Step 2 (tag and archive).** `autoArchiveMinutes` (60) is set on the PR forum, and `feeds.prs.retainDays` is declared and
  validated here but acts only in step 3.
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
  when a post is due. The two second limit covers the webhook call, not the config and plugin load before it.

## Follow-ups that need a person

- Run `holocron setup notifications` (makes `#agent-log` and `HOLOCRON_NOTIFY_WEBHOOK_AGENT_LOG`), then add that name to the
  `agent` Environment in 1Password.
- Set `SENTINEL_CI_LOGS_DATASET` in the Sentinel Environments and list it under `repo.secrets.deploy`.
- Delete the old `waiting` tag by hand once the forum has `in review`.
- After a Sentinel deploy that knows the task: list `sync-prs` in `tasks:`, add its dispatch row and cron, and create its
  heartbeat.
- Give the Sentinel production deploy an environment URL so the deploys channel can link it.

## Not doing

- No Discord to GitHub write path for pull request state (decided in step 4).
- No per-command post for human runs by default.
- No change to the Comlink relay's embeds: they are structured on purpose.

## Open questions

- Whether Discord hides an archived forum post from the default view (checked in step 3 before its default changes).
- The name `#agent-log`: the owner can rename it in the layout without a code change.

## Tests and gates

Every step ships tests for each branch it adds (patch coverage is checked by Codecov and counts branches), the docs for
what it adds, doc comments on every exported member (the `documentation` flag), a Sentinel bundle under its size guard,
and prose that passes the inclusive-language check (`lint:language`). Steps that touch Discord are tested against fakes;
the live effect of each is listed under "Not verified" in its pull request.
