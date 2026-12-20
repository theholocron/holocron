# .humans

Everything a person needs to work on this repo on a fresh clone. It is the counterpart of [`.agents`](../.agents/), which
holds what a coding agent needs.

```bash
./.humans/setup.sh                # set everything up, and upgrade what is already installed (safe to run again)
./.humans/setup.sh --no-upgrade  # the same, but leave installed tools at their version
./.humans/setup.sh doctor        # change nothing, report what is missing
```

| File                     | What it is                                                                          |
| ------------------------ | ----------------------------------------------------------------------------------- |
| [`setup.sh`](./setup.sh) | The setup script. Bash, because Node may not exist yet; it runs on macOS's bash 3.2 |
| [`Brewfile`](./Brewfile) | The one list of the tools the repo needs besides Node and pnpm                      |
| [`figxit/`](./figxit/)   | Makes the completion spec that lets Figxit autocomplete `holocron` (see below)      |

## What the script does

It runs these steps in order, prints a line for each, and ends with a list of what failed (exit 1) and what only you can
do. Running it again installs only what is missing and upgrades what Homebrew and `gh` already manage.

<!-- alex ignore postman-postwoman -->

1. **Installs the tools in the Brewfile** that are not already on your `PATH` (see below), then **upgrades** the ones
   Homebrew installed (`brew upgrade`, which skips what is current) and the `gh-stack` extension. `--no-upgrade` skips
   the upgrades.
2. **Installs the Postman CLI** (`postman`, the Homebrew cask `postman-cli`) when it is missing, in a step of its own
   rather than the Brewfile. See below.
3. **Checks the destructive command guard** (`dcg`), only in a repo whose `.claude/settings.json` runs it. See below.
4. **Checks Node** against the strictest `engines.node` in the workspace, and turns pnpm on through corepack.
5. **Checks your git identity.**
6. **Checks `gh` and `op` are signed in.** It reports; it never signs in for you.
7. **Runs `pnpm install` and `pnpm build`.**
8. **Makes the Figxit completion spec** for `holocron`, only on a machine that has Figxit. See below.
9. **Sets up agent access** (`agent-access.sh`), on a machine with `op`: the private directory and file for the agent's
   Service Account token, taken with a hidden prompt and never echoed, then `holocron doctor agent`. See below.

`doctor` does the same checks and installs, enables and builds nothing.

## Agent access

An agent that runs while nobody is at the keyboard reads its credentials with `holocron start agent -- <command>`
(spec `tech-agent-secrets`). It needs a 1Password Service Account's token in `~/.config/holocron/agent.token` (or the path in
`HOLOCRON_AGENT_TOKEN_FILE`), mode 600, in a directory only you can use. When there is a terminal and no token yet,
`setup.sh` explains where the account is made (1Password.com, Developer, Service Accounts, read access to the `agent`
Environment only) and reads the token with a hidden prompt straight into the file: never echoed, never an argument, never in
your shell history, and never over a token that is already there. A file or directory of yours that is open to others is
tightened. Press Enter to skip: an agent is optional, so a machine without one is not a problem and `doctor` says so. Then
`holocron doctor agent` checks the whole setup, including that the account reaches the `agent` Environment and no other.
The token is a file and not a Keychain item on purpose, and it rotates by replacing the Service Account every 90 days (to
replace the file, remove it first: the step never overwrites one); both are explained in
[`start agent`](/holocron/commands/start-agent/).

## Why each tool

### Needed to run things

| Tool            | Command       | Why                                                                                                                                                                                                                                                                                       |
| --------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cloudflared`   | `cloudflared` | The connector for a Cloudflare named tunnel. `holocron dev` and `holocron new tunnel` run it so GitHub can reach a webhook server on your laptop at a stable hostname (`sentinel-dev.theholocron.dev`). The tunnel's token is handed to it in its environment, never on its command line. |
| `1password-cli` | `op`          | The `vault` and `credentials` providers read **1Password Environments** through it, so tokens and app secrets are not kept in files on disk or in your shell profile. It needs the 1Password desktop app's CLI integration, which is what lets you unlock with Touch ID.                  |
| `gh`            | `gh`          | GitHub's own CLI. `holocron new` and the `probe` commands use it, and it is the quickest way to open and check pull requests and to get a token for `holocron setup` (`GITHUB_TOKEN=$(gh auth token)`).                                                                                   |

### Needed to export the request collections

| Tool          | Command   | Why                                                                                                                                                                                                                                                                 |
| ------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `postman-cli` | `postman` | `holocron export requests --to postman` runs `postman collection migrate` to write a collection in Postman's schema 3.0 YAML. It is installed by its own step in `setup.sh`, not from the Brewfile, so a machine that never exports collections is not asked for it |

### Needed when the repo wires in the destructive command guard

| Tool  | Command | Why                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ----- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dcg` | `dcg`   | A repo with `agent: ["claude", { dcg: true }]` in `holocron.config.ts` has a `PreToolUse` hook in `.claude/settings.json` that runs `dcg` before every Bash call Claude Code makes. It is not in Homebrew, and its installer is a script from the tool's own repository, so `setup.sh` prints the command and leaves running it to you (`doctor` fails when it is missing). A repo that does not opt in is not asked for it |

### Needed to run `holocron run ci` locally

`holocron run ci` runs exactly the checks that gate a pull request, in CI order, and the pre-push hook runs it in strict
repos. These four are the linters it shells out to; without one, that check is reported as skipped locally and left to CI,
which is a round trip you would rather not spend.

| Tool                   | Command                | Check               | Why                                                          |
| ---------------------- | ---------------------- | ------------------- | ------------------------------------------------------------ |
| `actionlint`           | `actionlint`           | `lint:code`         | Finds mistakes in GitHub Actions workflow files              |
| `betterleaks`          | `betterleaks`          | `scan:secrets`      | Fails if a secret is about to be committed                   |
| `yamllint`             | `yamllint`             | `lint:data`         | Keeps YAML (workflows, configs) valid and consistent         |
| `editorconfig-checker` | `editorconfig-checker` | `lint:editorconfig` | Enforces `.editorconfig` (tabs, line endings, final newline) |

## Why the script checks what it does

- **Node.** The workspace needs a Node at least as new as the strictest `engines.node` in any `package.json`. A shell on an
  older Node does not fail noticeably: dependencies resolve differently and a typecheck fails in a package you never touched.
  The script reads the minimum from the manifests, so the version is never written down twice. Install Node yourself
  (with `n`, `nvm` or `fnm`): the script does not, because a second Node from Homebrew would combat the one you already
  manage.
- **pnpm.** The repo pins its pnpm version in `packageManager`; corepack installs exactly that one. Never use `npm` or
  `yarn` here.
- **Git identity.** Every commit is signed off (`git commit -s`, the DCO check), and the trailer comes from
  `user.name` and `user.email`.
- **`pnpm install`.** It also installs the git hooks (husky): `commit-msg` checks the commit message and `pre-push`
  runs the checks above.
- **`pnpm build`.** The `holocron` CLI is built from this repo, so on a fresh clone the command does not exist until the
  build has run. After it, `pnpm exec holocron --help` works.

## Figxit completion

[Figxit](https://figxit.dev) reads one spec per command from `~/.config/figxit/specs/<command>.js`.
[`figxit/gen-holocron-spec.mjs`](./figxit/gen-holocron-spec.mjs) builds `holocron.js` by walking `holocron --help` three
levels deep (commands, their descriptions and options), so the completions follow the CLI. `setup.sh` runs it after the
build, when Figxit is installed and the spec is missing or older than `cli/cli/dist/cli.mjs`; it takes about a minute, so
it is skipped otherwise. Run it by hand with `node .humans/figxit/gen-holocron-spec.mjs [path-to-cli]`. Positional values
(`run <task>`, `probe <provider> <probe>`) are not completed, and `probe` and `provider` list no subcommands, because their
names come from the config at run time.

**Through `pnpm`.** `setup.sh` also copies [`figxit/pnpm.js`](./figxit/pnpm.js) to `~/.config/figxit/specs/pnpm.js`, so
`pnpm exec holocron ...` and `pnpm holocron ...` complete with the `holocron` spec. A user spec replaces Figxit's bundled
one rather than adding to it, so that file imports the bundled `pnpm` spec from the app (`$FIGXIT_SPECS`, then
`/Applications/Figxit.app` or `~/Applications/Figxit.app`) and adds a `holocron` subcommand under `exec` and at the top,
each with `loadSpec: "holocron"` (Figxit merges the named spec in as it walks the line). If the bundled spec cannot be
loaded the import fails and Figxit falls back to its own, so pnpm completion is never lost. A `pnpm.js` of yours without
the `holocron-managed` first line is never overwritten; add the same two subcommands to it by hand. `npx holocron` and
`pnpm dlx` are not covered. This was checked by loading the spec in Node and reading Figxit's engine code, not in a live
Figxit session.

For bash or zsh without Figxit, `holocron completion` prints a completion script (`source <(holocron completion)`).

## Why it installs only what is missing

`brew bundle` installs every line of a Brewfile, even a tool you already have from somewhere else (the 1Password
installer, an older Homebrew prefix), which leaves two copies and an unclear winner on your `PATH`. The script instead
looks for each tool's command and runs `brew install` only for the ones it cannot find. A line in the Brewfile names its
command when that differs from the package: `cask "1password-cli" # bin: op`. `brew bundle --file .humans/Brewfile` still
works on its own if you prefer it. Once a tool is there, the script upgrades it only when Homebrew installed it (`brew list`
shows it), so a copy from somewhere else is never touched.

## What it will not do

| Not done                          | Why                                                                                            | What to do                                                                                                  |
| --------------------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Install Homebrew                  | Running a script downloaded from the internet in your shell is your decision, not a setup step | Install it from <https://brew.sh>, then run the script again                                                |
| Install the 1Password app         | It is a large app most people already have, and a second copy breaks the CLI integration       | Install it, then turn on **Settings, Developer, Integrate with 1Password CLI**, then check with `op whoami` |
| Sign in to GitHub                 | It is interactive                                                                              | `gh auth login`                                                                                             |
| Install tools on Linux or Windows | The Brewfile is Homebrew's                                                                     | The script prints which tools are missing; install them with your package manager                           |

When both accounts are signed in, `pnpm exec holocron doctor` checks the rest (providers, tokens, the config).

## Adding a tool

If a command, a check or a workflow needs a tool that is not Node or a package from the workspace, add it to the Brewfile
in one line, and add `# bin: <command>` when the command is not the package name. Do not leave it as an install hint in an
error message or a README alone: this is the one list, and the script and this page read from it. Then add a row to the
table above saying what needs it.

## When something fails

| You see                                                                   | Cause and fix                                                                                                                                                                                                                                                                                    |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `node X is older than the Y the workspace needs`                          | Upgrade Node (`n Y`, for example) and open a new shell.                                                                                                                                                                                                                                          |
| `git user.name and user.email are not set`                                | `git config --global user.name "…"` and `git config --global user.email "…"`                                                                                                                                                                                                                     |
| `op` shows as not signed in                                               | Turn on the 1Password CLI integration (above), unlock the app, and run `op whoami`                                                                                                                                                                                                               |
| The `pre-push` hook fails on something unrelated to your change           | Run `./.humans/setup.sh doctor` first: an old Node or a missing linter is the usual cause. `git push --no-verify` skips one push, so use it only once you know the cause                                                                                                                         |
| `node_modules lacks the hoisted link that astro-config's typecheck needs` | A `typecheck` failing in `astro-config` on `Cannot find module '@astrojs/markdown-remark'`, with CI green. An install made before the lockfile listed that package keeps no link to it, and `pnpm install` finds nothing to do. Run `pnpm install --force` (or `./.humans/setup.sh`, which does) |
| `brew install` fails                                                      | Run `brew doctor`, fix what it reports, and run the script again                                                                                                                                                                                                                                 |
