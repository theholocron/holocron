# `@theholocron/base-template`

<!-- holocron:description -->

A minimal template for repositories that ship no code, with the repo configuration and nothing else.

<!-- /holocron:description -->

<!-- holocron:template-only -->

## Use this template

This section is for the moment you create a repository from this template. It is not in the repository you create.

### One command (recommended)

You need [Node.js](https://nodejs.org) 22 or later, [pnpm](https://pnpm.io) and the [GitHub CLI](https://cli.github.com), signed in once with `gh auth login`. From the folder where the new repository should live, run:

```bash
pnpm dlx @theholocron/cli new repo base my-repo \
  --description "What my-repo does" \
  --homepage "https://my-repo.example.com" \
  --no-open-source
```

It creates `theholocron/my-repo` from this template, renames every `base-template` reference, runs `holocron sync` (the workflows, hooks and settings files this template leaves out) and runs `holocron setup` (branch rules, labels and teams).

- Say whether the repository is public with `--open-source` or `--no-open-source`. On a terminal you are asked (the default is private); with no terminal and neither flag the command stops.
- `--org <name>` creates it under another owner, and `--help` lists every option.
- `holocron setup` needs tokens: [Tokens](https://docs.theholocron.dev/holocron/tokens/) says which ones and where to keep them. Add `--no-verify` to skip the install, sync and setup and run them yourself.

### Already used the "Use this template" button?

GitHub copied the files and ran nothing, so do the steps `new repo` would have done:

1. Clone your new repository and go into it:

   ```bash
   git clone https://github.com/<owner>/<repo>.git && cd <repo>
   ```

2. Find what still names the template, and change each to your own:

   ```bash
   git grep -n -e "base-template" -e "<description>" -e "<homepage>"
   ```

   Replace `base-template` with your repository's name, and fill in the description and the homepage.

3. Generate the files this template leaves out (workflows, hooks and settings files); there are no packages to install:

   ```bash
   pnpm dlx @theholocron/cli sync
   ```

4. Commit and push:

   ```bash
   git add -A
   git commit -s -m "chore: bootstrap from base-template"
   git push
   ```

5. Apply the repository settings (this needs the tokens above):

   ```bash
   pnpm dlx @theholocron/cli setup
   ```

6. Delete this section, down to its closing comment, from the README.

<!-- /holocron:template-only -->
