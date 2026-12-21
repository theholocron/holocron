---
id: SPEC-0131
status: draft
issue: theholocron/holocron#3401
blocked-by: []
related:
  - theholocron/holocron#3352
discussion:
  url: https://discord.com/channels/1303969001822486568/1584435742073946122
---

# `holocron screenshot`: before and after UI screenshots in the pull request

## Problem

A change to a page or component is hard to review from a diff. The reviewer has to run the branch, or trust the description. An agent that changes UI has no routine for showing what moved, and Chromatic covers only the component packages in this repository, not an app such as Rando's web and admin.

## Design

`holocron screenshot` captures a configured list of pages and writes a before and after into the pull request body.

### Config

```ts
screenshots: {
  apps: {
    web: {
      user: "user_2abc", // the auth provider's id for the test user (not a secret)
      pages: [
        { file: "apps/web/app/login/login-page.screenshot.png", path: "/login" },
        { file: "apps/web/src/features/lists/favorites-view.screenshot.png", path: "/favorites", auth: true, redacts: true },
      ],
    },
  },
}
```

Pages come from config. They are not derived from the diff: which routes a change touches is a guess, and a wrong guess shows the reviewer the wrong page. A page's `auth: true` makes the run sign in first (see Authentication).

Keyed by app so more can be added, but only `web` is built: the first version captures a web page in a browser. Native and admin are later entries of `apps`, not a redesign. An app takes an optional `baseUrl` (default `http://localhost:3000`, overridden for every app by `--base-url`), `viewport` (default desktop, 1280 by 800), `signInPath` (default `/login`, where the ticket is redeemed) and `user` (required when a page has `auth: true`). The block is validated when the config loads (`validateScreenshots()`): a file must end in `.screenshot.png`, stay inside the repository and be listed once.

### Where the images live

Committed in the repository, as a file that lives with the page or component it shows: `<name>.screenshot.png` beside the source (for example `apps/web/src/features/lists/favorites-view.screenshot.png` next to `favorites-view.tsx`). Each page entry names its file, so the command never guesses a location, and a screenshot moves with its component in a rename. A further viewport, if an app lists one, is `<name>.<viewport>.screenshot.png`. Next only treats `page`, `layout` and the other reserved names as route files, so a `.png` inside `app/` is not a route. Nothing is hosted elsewhere, because GitHub has no API to upload an image into a pull request body and a second host (R2, Pages) is another service and token for something public by default.

- **After** is the file in the pull request. **Before** is the same file at the pull request's base commit (`git show <base>:<path>`), so no deployed preview of `main` has to be up. A page with no file at the base is shown as "new".
- A file is rewritten only when its bytes change (built; comparing decoded pixels would need an image library, so a re-encode with identical pixels would still count as a change). Capture uses a fixed viewport, animations off and the caret hidden, which keeps the output stable. PNG optimisation and a size cap per file are not built. The files stay in history after a squash merge, which is the cost of this choice.
- The body links the files at the pull request's head commit, so the image a reviewer sees is the one that was reviewed.

### Who commits them

The author, locally, in two steps (built this way because the body links the files at the head commit, which does not exist until the pictures are committed and pushed):

1. `holocron screenshot` captures the pages and writes the pictures that changed. It prints the next step.
2. After committing and pushing, `holocron screenshot --body` puts the committed pictures into the open pull request's body. It refuses a picture with uncommitted changes or one that is not in `HEAD`, warns when the branch is not pushed, and fails when no open pull request has the branch.

CI does not push commits to a pull request branch: DCO requires a sign-off on every commit and a push re-triggers every check. CI may run `holocron screenshot --check`, which writes nothing and fails when a committed image no longer matches the page (the way `validate:generated` does for generated files). The check is built; making it a required check is not part of the first version.

`--show-before` (with `--body`) adds the "before" column; without it only the after images are shown. Comparing two live URLs (`--before <url>` and `--after <url>`) is not built.

### The pull request body

A managed block between markers (`<!-- holocron:screenshots -->` and `<!-- /holocron:screenshots -->`), a table of the new and changed pages (unchanged ones are counted in the heading and left out) with an optional before column. It is written through `Source.updatePullRequest` with `upsertManagedBlock()` of `@theholocron/git-utils` and never touches the text outside the markers, so a person's description survives a rerun. Reading the existing body needed an optional `body` on `Source`'s `PullRequest`, which the GitHub plugin fills. No open pull request for the branch is a failure that says so.

### Authentication

Authenticated pages sign in as a dedicated Clerk test user, one per instance the previews use, holding only synthetic data.

- The `auth` capability gains an optional `createSignInToken(userId)`; the Clerk plugin implements it over `@theholocron/clerk-client` (`POST /v1/sign_in_tokens`), and the command asks the capability, never Clerk. The browser redeems the token, so no password or sign-in form is involved. Why the capability and not a direct client call from the command: the CLI stays vendor-neutral (the same rule that keeps `@sentry/node` behind an adapter), a repo on another auth provider swaps one config entry, and the command's tests stub the capability. The cost is an interface change: the method is optional, so existing providers need nothing, and a provider without it makes `auth: true` pages a failing step that says so.
- The secret key lives in the layer that runs the command (`ci`, and `dev` for a person or agent). A key is never printed or written to a file.
- Rando's admin app admits only `ADMIN_ALLOWED_EMAILS`, so screenshotting admin means adding the test user's email to the preview allowlist. That is a deliberate change in that repository, not something the command does.

### Redaction

Any element with `data-redacted="true"` is covered by a solid box in the image (Playwright's `mask` option). The page's DOM and data are untouched, only the picture changes.

- An attribute, not a prop on every component. It goes where a component renders personal data (a contact's name, email, phone, address and notes; the signed-in user's name and email). A small `<Redacted>` wrapper keeps that consistent in an app.
- It fails open: an element nobody marked is shown. So the first protection is that the test user has only synthetic data, the attribute is the second, and the agent rule below is the third.
- A page that declares `redacts: true` and has no match fails the run, so a refactor cannot silently drop the marks. It is an error from the start (the flag is opt-in per page, so there was nothing to warn about first).

### The privacy rule for agents

Screenshots are committed and public by default. `.holocron/org.md` (carried into every repository's `AGENTS.md` by `holocron sync`) gets a rule: an agent that thinks a page shows something private (a real person's data, an email address, a token, an internal URL) stops and asks before committing the image.

### Provider

The first version is a command that drives Playwright, run by the author and optionally by a reusable workflow for `--check`. It does not add a capability: a capability needs the organization's `holocron_capabilities` property updated first (#1862) and has one provider. A `browser` or `screenshots` capability is a follow-up if a second tool (Cypress, a hosted service) is ever wanted.

## Not in the first version

- `--check` in CI as a required check.
- Deriving pages from the diff.
- Native (Expo) and admin entries of `apps`: only `web` is built. Native screens also need another capture route, since `data-*` does not pass through React Native components the way it does on the web.
- Diffing images into a visual-regression gate (Chromatic still owns that for components).

## Open questions

1. Confirm against the Next version in Rando that a `.png` inside `app/` is ignored by the router.
2. One test user per instance, or one per app? Only web is built, so one is enough for now; admin later needs the allowlist.

## Not verified

Nothing here has run. Playwright's `mask` and Clerk's sign-in tokens are taken from their documentation, not from a run against Rando.
