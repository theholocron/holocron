# `holocron screenshot`

Spec `tool-screenshot-command` (`.notes/tool-screenshot-command.spec.md`), issue #3401. User-facing text is `docs/src/content/docs/commands/screenshot.mdx`; this page is for someone changing the code.

## Layout

- `cli/cli/src/screenshot/` is the library, with no command code in it:
  - `screenshot-jobs/`: `screenshotJobs()` turns the `screenshots` config into one `ScreenshotJob` per page (defaults: `http://localhost:3000`, 1280 by 800, `/login`).
  - `capture-screenshots/`: `captureScreenshots()` over a `ScreenshotDriver` and `ScreenshotSession` (the interfaces a test fakes). One session per app, so a sign-in is made once; a page that fails is a `fail` result and never stops the rest; a failed sign-in fails the app's signed-in pages only.
  - `playwright-driver/`: `createPlaywrightDriver()`. Playwright is loaded from the repository that runs the command (`createRequire(<root>/package.json)`), so the CLI has no dependency on it and a repo pins its own version. `REDACTED_SELECTOR` is `[data-redacted="true"]`, passed to Playwright's `mask`.
  - `screenshot-block/`: `renderScreenshotBlock()` and `applyScreenshotBlock()` (over `upsertManagedBlock()` of `@theholocron/git-utils`, so a block lines cannot be blank: the summary is in the heading, because a plain line after a GFM table is read as a row).
- `cli/cli/src/commands/screenshot/`: `runScreenshot()` (capture mode and `--body` mode, every side effect injectable: `createDriver`, `files`, `git`), the command module and the menu entry.
- `cli/cli/src/config/validate-screenshots/`: `validateScreenshots()`, called by `resolveConfig()`.

## Rules the code keeps

- **The ticket is a credential.** `createSignInToken()` (optional on the `auth` capability, with `revokeSignInToken()`) returns `{ id, token, queryParam }`. The token goes only into the sign-in URL the browser opens, and is revoked in a `finally`. No message, log or report carries it; the capture tests assert that.
- **The author commits the pictures.** `--body` refuses a screenshot with uncommitted changes and a picture not in `HEAD`, because the body links the files at the head commit (`https://github.com/<repo>/blob/<head>/<file>?raw=true`). "Before" is the file at `git merge-base HEAD origin/<default>`; blobs are compared by id (`git rev-parse <sha>:<file>`), never by reading binary output.
- **Bytes, not pixels.** A file is rewritten when its bytes differ. Playwright's output is stable with animations off and the caret hidden, but a re-encode with identical pixels would still count as a change; the spec's "only when pixels change" is the goal this approximates.
- **`PullRequest.body`** (optional) was added to `Source` so `--body` can keep the text around its block; the GitHub plugin fills it.
- **A page only has to arrive.** `goto()` waits for `domcontentloaded`, then gives `load` (10 seconds) and `networkidle` (5 seconds) each a bounded wait that never fails the run, and the picture is taken of what has rendered. Waiting for `networkidle` or `load` outright timed out on rando's live login page (analytics and Clerk's script on a slow CDN), so do not tighten these back to a required state.
- **No `default` on the `check` and `body` flags.** yargs counts a default as "set", so `.conflicts("check", "body")` failed every run, `holocron screenshot` with no flag included. The command test parses with real yargs for this reason; a fake builder hid it.

## Verified live (2026-12-21)

One real run: Chromium (Playwright 1.66.1, loaded from rando's `node_modules`) captured rando's production `/login` through `--base-url https://rando.id` with the released CLI's plugins, and the two signed-in pages failed per page with "no Clerk secret key found" (no 1Password session), naming no secret.

## Not verified live

A signed-in page (the sign-in ticket redeemed by `__clerk_ticket`), `--body` against a real pull request and the redaction mask on a real page. Taken from documentation: Clerk's `POST /sign_in_tokens` and the `__clerk_ticket` query parameter the sign-in page reads, and Playwright's `mask`.

## Not built

Comparing two live URLs (`--before`/`--after`), `--check` as a required CI check, native and admin entries of `apps`, deriving pages from the diff.
