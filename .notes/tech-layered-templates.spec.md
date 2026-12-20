---
id: SPEC-0127
status: draft
issue: theholocron/holocron#2946
blocked-by: []
related:
  - theholocron/holocron#2906
  - theholocron/holocron#1229
  - theholocron/holocron#2936
discussion:
  url: https://discord.com/channels/1303969001822486568/1578508494619807776
---

# Layered templates, applied by a command

> Epic: #2906. Amends `docs/wiki/specifications/tech-template-repos.spec.md` (SPEC on `main`): decision 2 there, archiving `monorepo-react` and `monorepo-nextjs`, is withdrawn. All eight templates stay. Findings were measured on 2026-12-04 from the conformed templates of #2931 and the open PRs #2940 to #2945.

## Problem

The templates are used by other repositories and services, not only by us. They build on each other (`node` is a `base` plus a package, `cli` is a `node` plus a binary, `nextjs` is a `react` plus a framework), yet each one is a full copy in its own folder and its own GitHub repository.

Measured over the six conformed templates (`base`, `node`, `cli`, `react`, `nextjs`, `monorepo`):

- 162 distinct paths. **36** are byte-identical in more than one template, **35** are at the same path with different content, and **91** belong to one template.
- The same-path files that differ are the ones every template needs: `package.json`, `pnpm-workspace.yaml`, `tsconfig.json`, `eslint.config.ts`, `README.md`, `AGENTS.md`, `holocron.config.ts`, `.gitignore`, `knip.config.ts`.
- Between neighbours: `react` to `nextjs` share 38 of 82 files byte for byte; `node` to `cli` share 11 of 79; `base` to `node` share 2 of 32.

So whole-file inheritance would cover about a fifth of the files. A layer model needs rules for **merging** the files that differ, not only for overriding them.

A person using a template today gets a repository copy and then runs a command (`holocron new repo`) that renames it. There is no command that applies a template to an existing repository, and nothing that brings a repository up to a newer template.

## Goal

Templates live once, as layers, in this monorepo. A command renders the layers of a type into a repository, with the repository's own name, description and options, so it is fully set up for Holocron: its `holocron.config`, the Sentinel checks, the workflows, the org `AGENTS.md` block and everything `sync` and `setup` add. A second command brings a repository up to a newer version of its template without overwriting what the person changed.

## Design

### A template is a chain of layers

A layer is a folder `templates/<layer>/` holding files and one `layer.json`:

```json
{ "extends": "node", "presets": ["withNode", "withTypecheck"], "vars": ["name", "description"] }
```

`extends` names the layer below (none for the root). A **type** is a layer that people can ask for. The chains:

```text
base
 └─ node
     ├─ cli
     ├─ react ── nextjs
     └─ monorepo ── monorepo-react ── monorepo-nextjs
```

Rendering a type applies its chain from the bottom: for each path, the nearest layer's file wins unless the path's kind has a merge rule (next section). A layer can also delete a path a lower layer wrote (`"remove": ["stylelint.config.ts"]`).

### Merge rules by file kind

| Kind                                                                             | Rule                                                                                                                                                              |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| JSON (`package.json`, `tsconfig.json`, `.devcontainer/devcontainer.json`)        | Deep merge; arrays of strings are the union; keys are sorted the way `sort-package-json` does. A layer sets a key to `null` to remove one.                        |
| YAML (`pnpm-workspace.yaml`)                                                     | Deep merge; the `catalogs` maps merge by package name.                                                                                                            |
| Line lists (`.gitignore`, `.npmrc`, `.node-version`)                             | Union of lines, in layer order; the last layer wins for a single-value file.                                                                                      |
| Markdown (`README.md`, `AGENTS.md`)                                              | Named sections: `<!-- holocron:section name -->` blocks replace or append by name; text outside a block is the upper layer's.                                     |
| `holocron.config.ts`                                                             | **Generated, not merged.** Each layer lists `presets` in `layer.json` and the renderer writes one `compose(...)` from the chain's lists. No TypeScript is merged. |
| Everything else (source, configs such as `eslint.config.ts`, `vitest.config.ts`) | The nearest layer's file wins as a whole. A tool config that a lower layer already has and a higher layer changes is written in full by the higher layer.         |

Merges apply to a closed list of kinds, by file name or extension, so a layer cannot make the renderer guess.

### Variables

Placeholders become variables: `{{name}}`, `{{slug}}`, `{{description}}`, `{{homepage}}`, `{{org}}`, `{{year}}`. They replace the `<description>`-style placeholders and the slug rename in `new repo` (`deriveVariants()`), so there is one mechanism and a template source never contains the template's own name.

### Three kinds of file

- **Generated:** files `holocron sync` and `holocron setup` own (workflows, `turbo.json`, `codecov.yml`, the org block of `AGENTS.md`). Layers never carry them; `generateRepoFiles()` is the list. Unchanged from the first spec.
- **Starter:** files the template writes once and the person then owns (`README.md`, `src/`, `docs/`, `package.json` values they edit).
- **Merged:** keys or sections the template owns inside a file the person also edits (the template's dependencies in `package.json`, a named section of the README).

### The commands

`holocron new template <type> [--name] [--description] [--dir] [--dry-run] [--yes]`
: Renders the type's chain into the directory (the current one by default), which may be empty or a repository made with GitHub's "Use this template" button. It writes `.holocron/template.json`, then runs `sync` and `setup` the way `new repo` does. It refuses to overwrite a file that exists and differs, listing them, unless `--force`.

`holocron update template [--to <version>] [--dry-run] [--yes]`
: Renders the recorded type at the wanted version and compares with what the repository holds, three ways, using the manifest as the common base:

- a file that still matches what the last render wrote is replaced;
- a merged key or section is updated on its own and the person's other keys stay;
- a file the person changed is left alone, and the update prints the diff and writes the new version beside it as `<file>.template-new` only with `--write-new`.

`holocron new repo` stays as a wrapper: create the repository from the template repo, then `new template`.

The manifest `.holocron/template.json` records the type, the `templates-v` version, the variables, and for each file the hash of what was rendered and its kind. It is data the person can commit and read, public by design, and never holds a secret.

### What the template repos on GitHub hold

The eight repos stay, because GitHub's "Use this template" needs them and other services call them. One source, two outputs:

- **Rendered output (recommended):** on each release of the `templates` group, `sync templates` renders every type with example variables and publishes the result to `<type>-template`, tagged with the group version. A person or service that never installs Holocron still gets a complete, working repository from the button, with the manifest in it so a later `update template` works.
- **A stub:** the repo holds only a README that says to run `holocron new template <type>`. Smaller, but a repo made by the button alone is empty.

The rest of `sync templates` (tag, the major tag, one commit per changed file) is as built in #2926 and #2934.

## What happens to the work already done

- `templates/node` (merged, #2931) becomes the layer `node` plus the root layer `base`; its test (`describeTemplate`) tests the **rendered** type.
- The open conform PRs (#2940 to #2945) are correct per type and stay the reference for what each type contains. They are refactored into layers by the first rollout step below, not thrown away; none needs to merge before the model is settled.
- `describeTemplate()` keeps its assertions; it calls the renderer instead of copying a folder.
- `new repo`'s sync step (#2928) stays; it moves into the wrapper.
- `monorepo-react` and `monorepo-nextjs` become layers like the others; issue #2937 (archive) is closed as not planned.

## Rollout

1. The renderer: layers, `layer.json`, merge rules, variables, and the manifest, in `cli/cli` with fakes and 100% coverage of the merge rules; no command yet. Unit tests per kind of merge.
2. Fold `templates/base` and `templates/node` into layers and prove the rendered output equals today's conformed folder (a snapshot test).
3. `holocron new template` and `update template`, with their docs pages and registry entries.
4. Fold in `cli`, `react`, `nextjs`, `monorepo`, then the two monorepo variants, one pull request each, each with the snapshot test of its rendered output.
5. `sync templates` publishes rendered output; the live proof (#2935) runs on `node`.

## Open decisions

1. **Rendered output or stub for the template repos** (see above). Recommended: rendered output.
2. **Command names.** `new template` / `update template` follow the `new` and `update` verb groups that exist (`new repo`, `update issue`, `update work`). An alternative is `apply template`. Recommended: `new template` and `update template`.
3. **Markdown sections.** Named blocks are explicit and predictable, but a template author must place them. Alternative: heading-based merge (a section is a heading and its body), which needs no markers and breaks when a person renames a heading. Recommended: named blocks.
4. **`update template` on a file the person changed.** Print the diff and skip (recommended), or write `<file>.template-new` by default.
5. **Where the manifest lives.** `.holocron/template.json` (recommended, in the area folder of the Holocron directory spec, SPEC-0069) or a key in `holocron.config`.

## Risks

- The merge rules are the new surface: a wrong merge corrupts a `package.json`. Mitigation: a closed list of kinds, a snapshot test of every rendered type, `--dry-run` first, and `update template` never writes a file that changed since the render without `--force`.
- Rendered output published to a repo drifts if someone edits that repo by hand. Mitigation: the release overwrites it, and the repo's README says so.
- A long chain (`monorepo-nextjs` has five layers) is harder to read. Mitigation: `holocron new template --dry-run` prints which layer wrote each file.

## Not in scope

- Conforming the remaining types before the renderer exists (the open PRs wait).
- Changing what `generateRepoFiles()` owns.
- A way for people outside the organization to publish their own layers.
