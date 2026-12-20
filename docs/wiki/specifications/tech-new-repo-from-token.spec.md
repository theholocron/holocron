---
id: SPEC-0128
status: proposed
issue: theholocron/holocron#3053
blocked-by: []
related:
  - theholocron/holocron#3051
  - theholocron/holocron#3052
  - theholocron/holocron#3054
  - theholocron/holocron#2935
discussion:
  url: https://discord.com/channels/1303969001822486568/1579011858185060372
---

# Creating a repository from a template through the API

> Epic: #3051 (`new repo` works from a token alone). This spec is the second part: the capability method. The preflight is #3052 and the clone over the token is #3054.

## Problem

`holocron new repo` makes the repository with `gh repo create --template ... --clone`, so it needs a person's `gh` login on top of the tokens the rest of the command reads. The live proof of #2935 showed what that costs: with no admin token the follow-up `sync` is skipped while the command still reports `ok`. No capability creates a repository from a template, so the command has nothing else to call.

## Design

### The method

An optional method on the `source` capability, in the way the pull request methods are (`createPullRequest`, `markReady`):

```ts
createRepoFromTemplate?(input: RepoFromTemplateInput): Promise<RepoFromTemplateResult>;
```

- **Input.** `template` (`owner/name`), `owner` (the account that will own the new repository), `name`, `private` (default `true`) and `description` (left out when not given).
- **Result.** `fullName`, `cloneUrl` (the HTTPS URL `git clone` takes) and `created` (`true` on a success, since a repository that exists is an error).
- **GitHub.** `GitHubSource.createRepoFromTemplate()` calls `githubClient.repos.generateFromTemplate()`, which is `POST /repos/{template_owner}/{template_repo}/generate` with `{ owner, name, private, description }`. Branches other than the default are not copied.
- **Provider-neutral.** The names are no GitHub's (`template`, not `template_repository`); a provider with no template repositories omits the method.

### Never overwrites

Generating into a name that is taken is a 422 whose body (`ProviderApiError.details`, a raw string) says `name already exists on this account`. The client reads it with `String(err.details).includes("already exists")` and throws a `ProviderApiError` (status 422) that says `<owner>/<name> already exists; it was not touched`. There is no "reuse the existing repository" path: `new repo` is for a repository that does not exist, and an existing one may hold work. A 422 for another reason is returned as GitHub gave it.

### The token

The method uses the client the plugin's other repository-settings methods use, so it resolves like them: `HOLOCRON_ADMIN_TOKEN`, then the `github.admin` keyring entry (flag, environment, credentials provider, keyring, as every token). A call needs:

| Permission     | Level | Where                                                                                                                                                                  |
| -------------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Administration | write | the organization's repositories, with the token's resource owner the organization and its repositories set to all repositories (the new repository does not exist yet) |
| Contents       | read  | the template repository                                                                                                                                                |

The token already holds Administration write for `setup`; the new part is that the repository selection must include a repository that does not exist when the token is made, which only "all repositories" does. Contents read is new for the admin token and is declared for `local` and `dev` only (no workflow generates a repository): `contents: required` in the plugin's `tokens` export (`expectations.ts`) and a row in the `HOLOCRON_ADMIN_TOKEN` table of `docs/src/content/docs/tokens.mdx`, which `holocron probe docs tokens` compares.

### What `probe github token` can show

GitHub lists no permissions for a fine-grained token, so the probe tries each with a read. The `contents` read can show the token reaches a repository's contents, and any token can read a public one, so it is proof only on a private repository (the probe says so on a public one). Administration write on all repositories cannot be shown by a read: the `administration` row answers for the one repository the probe names. The docs say so; the first real `new repo` run is the proof.

### Waiting for the template's files (#3064)

`POST /repos/{template}/generate` answers as soon as the repository exists; GitHub copies the template's files afterwards, and until then the repository has no commit (`GET /commits` answers 409, "Git Repository is empty"). A clone made at once is empty, and `new repo` would rename and sync nothing. `generateFromTemplate()` therefore returns only once the first commit is there: it looks every 2 seconds, up to 30 times, treats a 409 or a brief 404 as not yet, and fails with a 408 `ProviderApiError` naming the repository, which exists by then, if the files never arrive. `cloneRepo()` also checks the clone has a commit (`git cat-file -e HEAD`) and fails before anything is renamed if it has none.

### Failure cases

| Status | Meaning                                                              | Error                                                                                                        |
| ------ | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| 201    | Made                                                                 | the result                                                                                                   |
| 403    | The token lacks Administration write or Contents read                | `ProviderApiError` (403) naming both permissions, the owner and the template                                 |
| 404    | The template does not exist, or the token cannot see it or the owner | `ProviderApiError` (404) saying the template was not found or the token cannot see it or create in the owner |
| 422    | The name is taken                                                    | `ProviderApiError` (422) `... already exists; it was not touched`                                            |
| other  | Anything else, including a transport failure                         | the client's own error, unchanged                                                                            |

## Choices to review

1. **The admin token, not a token of its own.** `HOLOCRON_ADMIN_TOKEN` already has Administration write and is what `new repo`'s follow-up `sync` and `setup` read, so one token covers the whole command. A separate `HOLOCRON_REPOS_TOKEN` would keep "create any repository" away from `setup`, at the cost of a tenth GitHub token to make and rotate (#2059). Chosen: the admin token. Reconsider if the "all repositories" selection is judged too broad for the admin token.
2. **An existing name is an error, not a success.** A pull request method is idempotent because a second pull request is useless; a second repository is not the same thing as the first. The method is safe to run twice because the second run changes nothing and says why.
3. **The error mapping lives in the client.** The client's tests reach Codecov and a plugin's do not, so the 403, 404 and 422 mapping is in `repos.generateFromTemplate()`, and the plugin method only maps fields.

## Out of scope

Calling the method from `new repo` (#3054), the preflight and the token check before anything is created (#3052), the clone over the token (#3054), copying branches other than the default, and deleting a repository a failed run left behind.

## Not verified live

Nothing here has run against the real API. To check, the maintainer runs `new repo` (after #3054) with a real admin token. Unverified: that the 403 and 404 bodies are what the client assumes (it reads only the status for those), that a fine-grained token with the organization as owner and all repositories can generate, that `private` is honored as it is for `gh`, and that the probe's Contents read behaves as described on a private repository.

## Tests and docs

Unit tests with `stubFetch` for 201, 403, 404, 422 (name taken), an unrelated 422 and 500, and the capability wiring (the admin token is used, never the pull requests token); the client's tests cover every line and branch of the method. Docs: the plugin README and its page, `docs/src/content/docs/tokens.mdx`, `docs/agents/architecture/pull-request-methods-on-source.md` and `AGENTS.md`.
