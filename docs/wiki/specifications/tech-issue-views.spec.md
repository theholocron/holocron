---
id: SPEC-0117
status: archived
issue: theholocron/holocron#2733
blocked-by: []
related:
  - theholocron/holocron#2430
  - theholocron/holocron#1744
discussion:
  url: https://discord.com/channels/1303969001822486568/1577024502343405658
---

# Issue views as code

## Problem

The saved views on a repository's Issues page (Blocked, Epics, No Epic, Backlog) live only in the GitHub UI. They are not in the repo, so nobody can review a change to one, and a new repository starts with none.

GitHub has no API for them. The GraphQL schema (checked 2026-11-30) has `createProjectV2View` and `updateProjectV2View`, which are views of a Projects board. The saved views of the Issues page have no read or write endpoint, so they cannot be created, listed or compared by a program.

## Design

### Declaration

`repo.views` in `.holocron/repo.ts`, next to `repo.labels`, names only. A view is a key (its slug) and:

| Field         | Meaning                                                                          |
| ------------- | -------------------------------------------------------------------------------- |
| `name`        | The view's name in GitHub                                                        |
| `filter`      | The search text, as typed in the filter box (`is:issue state:open is:blocked`)   |
| `description` | One line shown in the view's settings                                            |
| `icon`        | One of GitHub's view icons                                                       |
| `color`       | One of GitHub's icon colours                                                     |
| `visibility`  | `private` (only the person who saved it) or `public` (everyone with repo access) |

A load-time check (`validateRepoViews()`, beside `validateRepoLabels()`) refuses an empty name or filter, an unknown `visibility`, blank optional text and two views with one name (ignoring case). It does not judge the filter's scope or the icon and colour: GitHub documents neither, so any non-empty text is accepted and the search itself (`doctor repo`) is what refuses a bad filter.

### What setup and doctor do

A view cannot be made or read through the API (a view's node id does not resolve in GraphQL and the REST paths answer 404, checked 2026-11-30), so the commands can only report it, and a row can never turn green because a view exists. Decided: the rows are `info`, never a failure for a missing view.

- `setup` prints, per declared view, an `info` row with the name, the settings to fill in and the link that opens the search (`https://github.com/<owner>/<repo>/issues?q=<encoded filter>`), so saving the view is one click and a paste.
- `doctor repo` adds a `repo-views` row per view with the same link and the number of issues the filter matches today (one search request, count only). A filter the search API refuses is a failing row, so a typo shows before anyone saves it. That is the only failure: it is a real, checkable error.

There is no `manualViews` list: it would be a claim nothing can check, and it would go stale when a view is deleted. Nothing is deleted or compared with the UI. The row says so, so nobody trusts it more than it deserves.

### The views

| Name    | Filter                                                         | Icon, colour       | Visibility | Description                                           |
| ------- | -------------------------------------------------------------- | ------------------ | ---------- | ----------------------------------------------------- |
| Blocked | `is:issue state:open is:blocked`                               | alert, red         | private    | Let's unblock these                                   |
| Epics   | `is:issue state:open type:Epic`                                | rocket, purple     | private    | Each body of work, with its sub-issues                |
| No Epic | `is:issue state:open no:parent-issue -type:Epic`               | rocket, purple     | private    | Issues in no epic: attach one, or choose a better one |
| Backlog | `is:issue state:open -is:blocked -type:Epic sort:updated-desc` | issue opened, blue | public     | Open work that is not blocked, newest activity first  |

On 2026-11-30 they match 0, 5, 13 and 20 issues. `is:blocked`, `type:`, `no:parent-issue` and `linked:pr` were accepted by the search API.

### Suggested additions

Counted on 2026-11-30 against this repository. Declared with the four above: Ready to start, In flight, Mine, Blocking and Spikes, then No PR, No Assignee, No Type (the Untyped row) and No Label. A filter marked "unverified" was accepted by the API but its count looks wrong (it matched every open issue), so it is declared only after a person confirms the qualifier in the UI.

| Name           | Filter                                                  | Matches | Why                                                                                     |
| -------------- | ------------------------------------------------------- | ------- | --------------------------------------------------------------------------------------- |
| Ready to start | `is:issue state:open -is:blocked -type:Epic -linked:pr` | 18      | Backlog less what already has a pull request                                            |
| In flight      | `is:issue state:open linked:pr`                         | 2       | Work with a pull request open                                                           |
| Mine           | `is:issue state:open assignee:@me`                      | 22      | Personal view                                                                           |
| Blocking       | `is:issue state:open is:blocking`                       | 0       | What other work waits on                                                                |
| Untyped        | `is:issue state:open no:type`                           | 25      | Needs a Type (declared as No Type; unverified: matched every open issue)                |
| Bare epics     | `is:issue state:open type:Epic no:sub-issue`            | 3       | An epic with no children (unverified: the two counts do not add up)                     |
| No milestone   | `is:issue state:open no:milestone`                      | 2       | Nothing planned yet (checked 2026-11-30: 2 of 27 open issues, so the qualifier filters) |
| No project     | `is:issue state:open no:project`                        | 3       | On no board (checked 2026-11-30: 3 of 27)                                               |
| Spikes         | `is:issue state:open type:Spike`                        | 0       | Research waiting to end in a finding                                                    |

Not possible: "no project or a Someday project" in one issue-list view. Search does not allow `OR` between qualifiers ("Logical operators only apply to text, not to qualifiers") and a project's Status is not searchable from the issue list (`project-status:` matched nothing); on a board the `status:Someday` filter works, which is the roadmap's Backlog view. Not possible: a "stale" view. The search takes a fixed date (`updated:<2026-10-01`), never "60 days ago", so the filter would go out of date the day it is saved.

### Project boards

Views of a Projects board can be created through the API (`createProjectV2View`), so the project templates (`roadmap`, `sprint`) can carry the same filters and `project setup` applies them with no `todo`. The board spec (`command-project`) already declares views; this adds the issue-list filters above to the templates' view lists, where a filter means the same on a board.

## Not decided here

- The exact set of GitHub icons and colours (to read from the UI: GitHub does not document them).
- Whether a view's visibility can differ per person (it is the saving person's choice, so the declaration is a recommendation).

## Not verified

- Every filter in the second table marked unverified.
- That the link `issues?q=<filter>` opens the search with the filter filled in, and that "Save view" is offered from it.
- That a `sort:` term inside the filter is kept when a view is saved from the link.
