---
status: draft
issue: theholocron/holocron#3401
blocked-by: []
related:
  - theholocron/holocron#3352
---

# `holocron screenshot`: before and after UI screenshots in the pull request

## Problem

A change to a page or component is hard to review from a diff. The reviewer has to run the branch, or trust the description. An agent that changes UI has no routine for showing what moved, and Chromatic covers only the component packages in this repository, not an app such as Rando's web and admin.

## Design

`holocron screenshot` captures a configured list of pages and writes a before and after into the pull request body.

### Config

```ts
screenshots: {
  pages: [
    { name: "login", path: "/login" },
    { name: "contacts", path: "/contacts", auth: true },
  ],
  viewports: ["mobile", "desktop"],
}
```

Pages come from config. They are not derived from the diff: which routes a change touches is a guess, and a wrong guess shows the reviewer the wrong page. A page's `auth: true` makes the run sign in first (see Authentication).

### Where the images live

Committed in the repository, next to the page or component they show (for example `__screenshots__/login.desktop.png`). Nothing is hosted elsewhere, because GitHub has no API to upload an image into a pull request body and a second host (R2, Pages) is another service and token for something public by default.

- **After** is the file in the pull request. **Before** is the same file at the pull request's base commit (`git show <base>:<path>`), so no deployed preview of `main` has to be up. A page with no file at the base is shown as "new".
- A file is rewritten only when its pixels change. Capture uses a fixed viewport and animations off, and PNGs are optimised with a cap on each file's size, so history grows by real changes only. The files stay in history after a squash merge, which is the cost of this choice.
- The body links the files at the pull request's head commit, so the image a reviewer sees is the one that was reviewed.

### Who commits them

The author, locally: the person or agent runs `holocron screenshot` before pushing, which captures, writes the files and fills the body block. CI does not push commits to a pull request branch: DCO requires a sign-off on every commit and a push re-triggers every check. CI may run `holocron screenshot --check`, which fails when a committed image no longer matches the page (the way `validate:generated` does for generated files). The check is optional and not part of the first version.

`--show-before` adds the "before" column; without it only the after images are written. `--before <url>` and `--after <url>` compare two live URLs instead of the committed file (a preview of `main` against a pull request's preview, or a local run).

### The pull request body

A managed block between markers (`<!-- holocron:screenshots -->` and `<!-- /holocron:screenshots -->`), a table of page, viewport, before and after. It is written through `Source.updatePullRequest` and never touches the text outside the markers, so a person's description survives a rerun. No open pull request: the command prints the block and exits 0.

### Authentication

Authenticated pages sign in as a dedicated Clerk test user, one per instance the previews use, holding only synthetic data.

- The `auth` capability's Clerk provider makes a Backend API sign-in token for the user (`POST /v1/sign_in_tokens`); the browser redeems it, so no password or sign-in form is involved. **Not verified:** whether `@theholocron/holocron-plugin-clerk` exposes this; if not, the first task is to add it.
- The secret key lives in the layer that runs the command (`ci`, and `dev` for a person or agent). A key is never printed or written to a file.
- Rando's admin app admits only `ADMIN_ALLOWED_EMAILS`, so screenshotting admin means adding the test user's email to the preview allowlist. That is a deliberate change in that repository, not something the command does.

### Redaction

Any element with `data-redacted="true"` is covered by a solid box in the image (Playwright's `mask` option). The page's DOM and data are untouched, only the picture changes.

- An attribute, not a prop on every component. It goes where a component renders personal data (a contact's name, email, phone, address and notes; the signed-in user's name and email). A small `<Redacted>` wrapper keeps that consistent in an app.
- It fails open: an element nobody marked is shown. So the first protection is that the test user has only synthetic data, the attribute is the second, and the agent rule below is the third.
- A page that declares `redacts: true` and has no match fails the run, so a refactor cannot silently drop the marks. Warning first, an error once the pages are marked.

### The privacy rule for agents

Screenshots are committed and public by default. `.holocron/org.md` (carried into every repository's `AGENTS.md` by `holocron sync`) gets a rule: an agent that thinks a page shows something private (a real person's data, an email address, a token, an internal URL) stops and asks before committing the image.

### Provider

The first version is a command that drives Playwright, run by the author and optionally by a reusable workflow for `--check`. It does not add a capability: a capability needs the organization's `holocron_capabilities` property updated first (#1862) and has one provider. A `browser` or `screenshots` capability is a follow-up if a second tool (Cypress, a hosted service) is ever wanted.

## Not in the first version

- `--check` in CI as a required check.
- Deriving pages from the diff.
- Native (Expo) screens: `data-*` does not pass through React Native components the way it does on the web.
- Diffing images into a visual-regression gate (Chromatic still owns that for components).

## Open questions

1. Where does a page's `__screenshots__` folder go for a route (`apps/web/app/login/__screenshots__/`), and does Next treat a folder in `app/` as a route? A folder beginning with an underscore is private to the router, so the name above is safe; confirm against the Next version in Rando.
2. One test user per instance, or one per app (web, admin)? Admin needs the allowlist, web does not.
3. Does the Clerk plugin gain a sign-in-token method, or does the command call Clerk's Backend API through `@theholocron/clerk-client` directly?

## Not verified

Nothing here has run. Playwright's `mask` and Clerk's sign-in tokens are taken from their documentation, not from a run against Rando.
