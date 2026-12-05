# theholocron/base-template — agent operating contract

`CLAUDE.md` is a symlink to this file, so Claude, Codex, and every other agent
read the same rules. Put durable, repo-wide agent guidance here.

## What this repo is

<description>

`base-template` is a minimal skeleton for `theholocron` repositories that do not ship code (no `package.json`). It has
the repo configuration (`holocron.config.json`) and nothing else: `holocron sync` writes the workflows, linter
configs and the org agent instructions.

## Quality

- `holocron run ci` runs the checks the repo requires.
- Releases are automated by semantic-release (`.releaserc.json`) on push to `main`.
