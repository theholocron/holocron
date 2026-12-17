# `lint:openapi`

**An OpenAPI spec lint with Spectral** (#3346). An opt-in leaf of the `lint` suite: no preset lists it, a repo adds it to
`tasks:` with the spec it owns. For a spec rendered from code (rando-id/rando.id):

```ts
{
  name: "lint:openapi",
  required: true,
  with: {
    prepare: "pnpm exec tsx scripts/render-spec.ts",
    spec: "apps/api/.openapi-rendered.json",
    ruleset: ".spectral.yaml",
  },
}
```

- **Inputs** (the task's `with:`, passed to the reusable `ci/workflows/lint/openapi.yml`): `spec` (required), `ruleset`
  (default `.spectral.yaml` if the file exists, else Spectral's `spectral:oas`, written to a temporary file because the
  CLI has no flag for a built-in ruleset), `prepare` (a shell command run first from the repo root, after the setup
  action installed the dependencies), `fail-severity` (default `error`, Spectral's `--fail-severity`) and `paths` (a JSON
  array of path prefixes, the same relevance job `test:unit` has: a pull request that changes none of them skips the
  lint; a push and an empty list always run it).
- **Check name**: `lint:openapi / Run spectral` (`WORKFLOW_CHECK_CONTEXTS`).
- **Fails closed**: a missing or empty spec, a failing `prepare`, a ruleset that does not exist and a `fail-severity`
  Spectral does not take each fail the job; nothing has `continue-on-error`.
- **Spectral is pinned** (`SPECTRAL_VERSION` in the reusable, installed with `npm install -g`, as `test:perf` installs
  Lighthouse) to a release at least two weeks old. A repo's own copy is not used in CI, so every repo is linted by the same
  version; a local run prefers the repo's `node_modules/.bin/spectral`.
- **Local run**: the registry entry has `local: null` and a `localFromWith` function, `spectralPlan()`
  (`registry/spectral-plan/`), that turns the `with:` inputs into the same command as one shell script, run through `sh -c`.
  `runTask()` passes the inputs from the manifest (`RunTaskInput.with`, filled by `runWords()`, `runGroup()` and
  `runCi()`); no `spec` is a skip, never a failure. The script and the reusable are two copies of one command, so a change
  to one is a change to the other.
- **`yamlScalar()`** double-quotes a `with:` value YAML would misread (a `prepare` command with `: `, ` #`, a line break
  or a leading indicator), so the caller stays valid YAML.
- Not run in this repo: it has no OpenAPI spec, so its `tasks` do not list it.
