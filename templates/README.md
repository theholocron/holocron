# @theholocron/templates

The repository templates that `holocron new repo` copies, one folder per type. This folder is a tag-only release
group: a private package, no npm publish.

A release tags `templates-v1.x.y` and moves the major tag `templates-v1`, from `main` only, and only a change under
`templates/` counts. All templates share one version line. See
[the template repos spec](../docs/wiki/specifications/tech-template-repos.spec.md) and
[`AGENTS.md`](../AGENTS.md).

The template content itself is added in follow-up pull requests (epic #2906); this folder holds the group's package
until then.
