# Utils

Small, dependency-light helper libraries (`@theholocron/*-utils`): path walking, git remote parsing, JSON formatting and the like.

## What is in this folder

| Package                                             | Version | Published | What it is for                                                                          |
| --------------------------------------------------- | ------- | --------- | --------------------------------------------------------------------------------------- |
| [`@theholocron/array-utils`](./array-utils)         | 2.0.2   | public    | Convert or manipulate arrays                                                            |
| [`@theholocron/date-time-utils`](./date-time-utils) | 2.0.2   | public    | Handle dates and time                                                                   |
| [`@theholocron/env-utils`](./env-utils)             | 2.0.2   | public    | Runtime environment detection and typed env-var parsing                                 |
| [`@theholocron/fs-utils`](./fs-utils)               | 2.0.2   | public    | Walk a directory tree upward to find the nearest match or project root                  |
| [`@theholocron/git-utils`](./git-utils)             | 2.0.2   | public    | Parse git remote URLs, read a repo's remote, and maintain managed blocks in .gitignore  |
| [`@theholocron/json-utils`](./json-utils)           | 2.0.2   | public    | Stringify JSON with a trailing newline, preserving a file's own indent and line endings |
| [`@theholocron/location-utils`](./location-utils)   | 2.0.2   | public    | Location utilities                                                                      |
| [`@theholocron/misc-utils`](./misc-utils)           | 2.0.2   | public    | Miscellaneous utilities                                                                 |
| [`@theholocron/object-utils`](./object-utils)       | 2.0.2   | public    | Inspect and deep-merge plain objects                                                    |
| [`@theholocron/pkg-utils`](./pkg-utils)             | 2.0.2   | public    | Read package.json, list its dependencies and detect the package manager                 |
| [`@theholocron/storage-utils`](./storage-utils)     | 2.0.2   | public    | Storage utilities                                                                       |
| [`@theholocron/string-utils`](./string-utils)       | 2.0.2   | public    | Convert a string to any case or case to a different data type                           |
| [`@theholocron/uri-utils`](./uri-utils)             | 2.0.2   | public    | Grab details from a URL                                                                 |

Each package has a page under [https://docs.theholocron.dev/holocron/utils/](https://docs.theholocron.dev/holocron/utils/).

## What goes here

A generic helper that is not specific to one package; if the same helper is written twice in this repository, it belongs here. Not here: HTTP clients ([`clients/`](../clients)), tool config ([`configs/`](../configs)) and anything that talks to a vendor. The org-wide placement rules are "Where code lives" in the root [`AGENTS.md`](../AGENTS.md); this folder's own rules are in [`AGENTS.md`](./AGENTS.md).

## Releases

`utils/` was a separate repository and is now a release group: it releases on its own version line, tagged `utils-v*`, apart from the repo-wide `v*` release. The groups are listed in `release.config.ts` and in the `release` task of the config.

## Development

Run from the repository root after `./.humans/setup.sh`. Use pnpm only:

```bash
pnpm --filter @theholocron/string-utils run test:unit
pnpm --filter @theholocron/string-utils run typecheck
pnpm --filter @theholocron/string-utils run lint:code
pnpm --filter @theholocron/string-utils run build
```

To add a package, use the [`holocron-skill-util`](../skills/src/holocron-skill-util/SKILL.md) skill. Consumers in this repository use `workspace:^`.
