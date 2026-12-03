# Announcing a release (`sync releases`)

`holocron sync releases` (`commands/sync-releases/`, #2777, SPEC-0119 part 2) is a step of `sync`, like `sync incidents`.

- **Modules.** `released-packages/` (`releasedPackages(cwd, from, to)`: the public packages from `discoverPublicPackageEntries()`
  whose `version` differs between the two commits, read with `git show <rev>:<dir>/package.json`; `apps/` and `private` are
  left out; the dist-tag is the prerelease identifier or `latest`), `release-marker/` (`releaseMarker(id)`, the one
  definition of the marker, `-# release [<id>]`; the closing bracket stops `alpha.1` matching `alpha.10`), `render-release/`
  (message, thread name and one list item per package, linking to its version on npm) and `run-sync-releases/` (the orchestration).
- **What changed** (#2854). `release-changes/` (`releaseChanges(cwd, from, to, git?)`: `git log --no-merges -z from..to` read as NUL-framed subject and body fields, so a message cannot start a record, through `run-git/` with a 64 MiB buffer; the
  subject less a trailing `(#N)` plus the numbers on `Closes`/`Fixes`/`Resolves`/`Refs` body lines, `chore(release):` commits left
  out, none without `from` or when git fails) and `change-line/` (`- subject [#N](https://github.com/<repo>/issues/N)`,
  an `@` and `://` broken and Markdown characters escaped). `renderRelease()` puts up to eight lines between the link and the marker, adds `- and N more` when some
  are left out or do not fit, and writes the release link `<https://...>` and each ticket link `[#N](<https://...>)` so Discord draws no card (the `<>` count toward the 2,000), and keeps the message under 2,000 characters on a line boundary (a headline that alone is too long loses its link and is cut); the marker stays last.
  Read from local git, not the GitHub release body, because the release job's checkout already has the history and
  git needs no token or call; the body is built from the same commits.
- **Idempotence.** `findMessage(channel, marker)` first; the message is reused, a thread is started only when it has no
  `threadId`, `readThread()` is split into lines and only the lines not already there are passed to `postToThread()`.
  Never a second message. A half-done earlier run is finished by running it again. Chunking to the provider's limit is the
  provider's job.
- **No flag on the announcement.** `runSyncReleases()` calls `sendWithId(channel, message, { suppressEmbeds: false })`: the message has no suppress-embeds flag, because the flag appears to hide the thread bar under it (the thread exists but the channel does not show it; unverified, a live test, #2847). Check the next release shows the thread bar; revert to the flag if not. The thread's package lines keep the flag.
- **Provider.** Built only against the optional `Notifications` methods `sendWithId`, `findMessage`, `startThread`,
  `postToThread` and `readThread`; a provider without them is a failing row ("the notifications provider cannot start a
  thread"). `--dry-run` loads no provider and posts nothing; no changed package is a success row that posts nothing.
- **Workflow.** The reusable `ci/workflows/release.yml` has an `announce` job after `release` (not a dry run, `commit` not
  empty; its failure fails only itself). It needs the secrets `HOLOCRON_DISCORD_BOT_TOKEN` and
  `HOLOCRON_NOTIFY_WEBHOOK_RELEASES` (passed to the Discord provider as `HOLOCRON_DISCORD_WEBHOOK`, its default webhook) and
  warns and does nothing without them. Both are declared under `workflow_call.secrets`, because a reusable sees only declared
  secrets even under `secrets: inherit`. It runs for every release, each group announcing its own packages.
- **By hand.** With no webhook for the channel, `sendWithId()` posts as the bot in the layout's channel of that name
  (release-threads-on-discord.md, #2827), so a machine needs only the bot token.
- **Not verified live.** That the webhook post resolves to the `releases` channel through `HOLOCRON_DISCORD_WEBHOOK`, that the
  bot can create threads there, and the job in a real release. `.github/workflows/release.yml` is the reusable's generated
  copy and was written by copying the source under the generated header; `holocron sync workflows` does not write it.
