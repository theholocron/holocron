# `check release`

**`holocron check release`** (#3380). The `check` verb already held `check token`, `check monitor` and `check resolved`; `release` is
the fourth, read-only answer to "where is it". It answers what a merge to `main` set going: one row per release line, in the
release workflow's order, with a state, the version, the number of commits that count and one sentence on why.

**Lines.** `releaseLineSpecs()` (`commands/check-release/release-line-specs/`) lists the version groups of the `release` task (tags
`<group>-v<version>`) and then the repo-wide line (tags `v<version>`, packages outside the groups). Unlike `doctor releases`, which
drops a group that publishes nothing, a group that only tags (`ci`, `templates`) stays: it still cuts a release.

**What counts.** `planLine()` (`plan-line/`) takes the newest tag of the line on the channel (`latest` for `main`, the first
prerelease identifier for `alpha`), asks the io for the commits since it and keeps the ones that touch the line (a group's folder;
for the repo-wide line, any file outside every group folder) and release something (`commitBump()`, the rules of
`@theholocron/semantic-release-config`: `feat` minor, `fix`/`perf`/`refactor`/`chore(deps)` patch, a `!` or `BREAKING CHANGE:` major).
The next version is the last one raised by the biggest bump (1.0.0 with no tag) on `latest`; on `alpha` it is left to
semantic-release. The rules are written here a second time because the CLI does not depend on the config package; a change to
`releaseRules` there is a change to `commit-bump/` here. A group whose release config names more paths than its folder is
counted by its folder alone.

**State.** `lineState()` (`line-state/`) is pure: an active job is `pending`, a failed one `failed`; a newest tag npm never
received (`checkReleaseLines()`, the same comparison `doctor releases` makes, with its 30-minute grace) is `failed`, one npm may
still be receiving `pending`; with no counting commit the line is `released` when the newest tag was made at or after the latest
run started, else `nothing`; with counting commits it is `skipped` when the run saw all of them and its job finished green, else
`not started`. `jobState()` (`job-state/`) finds the line's job by name, `release <group> / Semantic release` (`release /
Semantic release` for the repo-wide line), and maps the provider's status words to `active`, `success`, `failed` or `none`.

**The run.** Through the `ci` capability (`listRuns({ branch, limit: 100 })`, the newest run named `release`, then the optional
`listJobs`). The GitHub plugin gained `listJobs` (a job's status is its conclusion once finished, else `queued`, `in_progress`,
`waiting`); no capability method was added. With no `ci` provider, one that does not load, one with no `listJobs` or a read that
fails, a note says so and the states come from git and npm. `--watch` reads again (after `git fetch --tags`) every
`--interval` seconds until every line is done, giving up after `--timeout` minutes as a failure, and prints only when the table
changed. The io (`CheckReleaseIo`, `realCheckReleaseIo()`) extends `doctor releases`' `ReleasesIo` with `commits()` (one
`git log --name-only`), `resolveBranch()` (`origin/<branch>` first), `fetchTags()` and `sleep()`.

Not verified against a live release run: the job names (taken from `ci.release.yml`'s caller jobs and the reusable's
`Semantic release` job) and the `released` rule's use of the tag's date (a lightweight tag carries its commit's date, which
semantic-release makes during the run).
