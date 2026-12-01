# Standards (codified in .claude/skills/holocron-skill-plugin/):

**Standards (codified in `.claude/skills/holocron-skill-plugin/`):**

- `--dry-run` global flag flows through `RuntimeContext.dryRun`;
  commands branch at the orchestrator layer, not in capabilities.
- `--token` global flag is repeatable. Bare form (`--token <value>`)
  sets `RuntimeContext.cliToken` as fallback for all plugins. Keyed
  form (`--token vendor=value`, repeated per provider) sets
  `RuntimeContext.cliTokens`; `PluginLoader` routes each entry to
  the matching plugin by `tuple.provider`, falling back to `cliToken`
  for unmatched providers. Plugins always receive a single `cliToken`.
- Cross-provider event sync uses normalized `AuthEvent` types in
  core + plugin-exported `parseWebhook(input): AuthEvent` utility
  (NOT a capability method). Swap auth providers without rewriting
  handlers.
- **Execution context** (`cli/cli/src/commands/contexts/contexts.ts`,
  spec `tech-cli-execution-contexts`, #576). Every command is tagged
  `global` (binary only), `repo-aware` (`./holocron.config`, no
  plugins) or `workspace` (plugin packages resolvable). New commands
  MUST get a `COMMAND_CONTEXTS` entry — `contexts.test.ts` fails
  otherwise. A `workspace` command calls
  `assertPluginsResolvable(loader, name)` right after `loader.load()`;
  it throws `WorkspaceContextError` (printed cleanly by `cli.ts`'s
  `USER_FACING_ERRORS` catch) only when every provider errored with a
  missing-package error — the global-install case.
- **Interactive fallback** (`cli/cli/src/interactive-menu/`, spec
  `tool-interactive-cli-menu`, #438). A command with a required positional
  gets a `COMMAND_REGISTRY` entry so a missing arg prompts instead of
  hard-failing; interactive prompting itself stays inline in `cli.ts`'s
  handler bodies (the same place `new repo` / `new plugin` already prompt),
  not in the `commands/*.ts` modules. Every prompt path checks
  `process.stdin.isTTY` first and throws `NonInteractiveError` (also in
  `USER_FACING_ERRORS`) instead of relying on `@inquirer/prompts`'
  `ExitPromptError` on a closed stdin. The generic prompting pieces
  (`pickMenuItem` / `searchChoices`, `promptForPositionals`, `promptForOptions`) live in
  `@theholocron/kyber/prompts`, which has no knowledge of commands, and `NonInteractiveError` (with the rest of the
  terminal output helpers and the cleaning of error text) in `@theholocron/kyber/ui`; code imports both from kyber
  directly, the CLI has no `ui/` directory of its own, and the retry notice on the spinner is kyber's
  `createRetryNotice(onRetry)`, registered once in `cli.ts` with `setProgressListener`.
  **Every command shows a spinner while it works** (#2763): the `cli.ts` middleware, which already sees each
  command's path, starts kyber's `startCommandProgress("<command>…")` (`commandProgressLabel()`,
  `cli/command-progress/`), so a new command is covered with no wiring. It is drawn after 250 ms, on stderr, only when
  `progressEnabled()` (stdout and stderr are terminals, not CI, not `--quiet`/`--log`), stays through the command's own
  output (ora draws around it) and steps aside while something else owns the terminal: a prompt or `waitForEnter`
  (the spinner watches `process.stdin.setRawMode`, which every prompt toggles) and a step with a spinner of its own
  (`createProgress().run` and `withSpinner` pause it through `pauseCommandSpinner()` and resume it). The label is the
  command's words only (`argv._`), never a positional, which can be a secret. A command that runs a child process
  with the terminal inherited (`run`, `deploy`, `publish`, `dev`, `new tunnel`, `new repo`, `new plugin`, `clone`,
  `install skills`, `update skills`, `open requests`, `start agent`, `upgrade`) is in `PROGRESS_EXEMPT` with a
  reason, because the child's output is invisible to the spinner; a test fails for an entry that is not a real
  command. A command with a slow step of its own still uses `withProgress` for a better label.
  `interactive-menu/` holds the rest, one folder per piece:
  `command-catalog` (kyber's `createCommandRegistry` over the Holocron entries), `run-menu-entries` and `probe-menu-entries`, plus `menu.ts`
  (kyber's `createMenu` bound to the `holocron` bin).
  A `MenuEntry` can also declare `options` (spec
  `tech-interactive-menu-options.spec.md`, #1052) so its yargs options are
  offered through the menu too, not only required positionals — required
  options are always prompted like positionals; everything else goes
  through one `checkbox()` ("set any options?") and only the picked ones
  are then prompted, in declaration order, honouring each option's `when`
  predicate over answers collected so far. A `secret: true` option is
  delivered to the spawned child through its env
  (`HOLOCRON_<KEY_IN_SCREAMING_SNAKE_CASE>`), never argv — `ps` and shell
  history both expose a child's argv, never its env.
  For a command whose options have a real either/or relationship instead
  of independent flags — `publish package`'s steady-state publish /
  `--initial` bootstrap / `--sync-trust` maintenance mode, which `when`
  alone could only approximate by silently dropping a contingent pick
  after the fact — declare `modes` instead of `options`: the user picks
  one workflow first ("What would you like to do?"), and only that
  mode's own options are ever shown, so nothing contingent on a different
  mode is ever offered in the first place. `publish package` is the
  first (and, so far, only) command that needs `modes`; every other
  command with options declares plain `options`. `promptForOptions`
  returns a `ResolvedOptions` (`{ options, answers, deferred }`) either
  way — `buildChildArgv`/`secretEnv` render both shapes identically,
  with no need to know which kind of command produced it. An option
  marked `askLast: true` (e.g. `publish package`'s `--otp`) is left out
  of `answers` and listed in `deferred` instead — its value isn't
  collected until `promptForDeferredOptions` is called right before the
  real (non-dry-run) spawn, never any earlier: a dry-run preview and a
  human confirming "proceed with the real run?" can both take a while,
  and a time-sensitive secret (a TOTP code) typed before either risks
  going stale before it's actually used — and a dry run never reaches
  the real npm call that would need it anyway. `required` and
  `askLast` compose independently: `required` only decides whether an
  option sits behind the checkbox (always included vs. opt-in);
  `askLast` only decides when its value is collected (upfront vs.
  deferred). `publish package`'s `--otp` is `askLast: true` always,
  and its `required` is computed once at module load from
  `HOLOCRON_NPM_ENFORCE_2FA` — an operator whose own npm account always
  enforces 2FA sets that env var in their own shell profile (never
  committed) to stop re-checking the OTP checkbox every run, without
  forcing an OTP prompt on anyone else publishing from the same repo;
  it's still collected last either way. Every registered command's yargs
  options are decided (#1052): `command-options.test.ts` (in
  `interactive-menu/command-catalog/`) runs each command's `--help`
  (from the same `COMMAND_MODULES` list the binary registers, so the test
  sees what `cli.ts` does), and fails when an option, apart from the
  global ones, is in neither the entry's `options` (or a mode's) nor its
  `skipOptions`, or when an entry names an option the command no longer
  has; it also fails for a command yargs registers that
  `COMMAND_CONTEXTS` does not know. The entries built per task (`run <task>`) and per probe are checked
  too (they share `RUN_SKIP_OPTIONS` / `PROBE_SKIP_OPTIONS`). A new
  `.option()` therefore needs a menu decision in its entry in the same PR:
  offer it, or skip it (the commands that prompt for their own answers
  on a terminal, like `new repo`, and the CI-only flags, skip theirs).
