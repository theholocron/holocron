# Flat task ids

**Flat task ids** (#1615, phase A of epic #1612, spec `ci-flat-task-vocabulary`). The astromech registry (`TASKS`) is
keyed by flat, verb-first ids: `<verb>`, `<verb>-<object>` or `<suite>:<leaf>` (`typecheck`, `build`, `test:unit`,
`lint:code`, `deploy-preview`, `release`). A suite (`test`, `lint`, `scan`) is declared by the `suite` field of its leaves,
never an id; `holocron run test` runs the leaves the repo's `tasks:` lists, in registry order, `holocron run test unit`
and `test:unit` run one (`resolveWords()`: words joined with `:`, longest match wins, the rest is the `[job]`
argument). `format` is prettier only: it writes, `--check` (the registry's `checkArgs`) reads, and `holocron run ci`
runs it read-only. The old dotted names (`verification.unitTests`, `sourceQuality.formatting`, ...) and their
`LEGACY_NAMES` map are gone (#1624, phase L): `holocron run`, `tasks:` and the manifest consumers (`isTask()`,
`resolveTaskName()`, `workflowKey()`) know only the flat ids. A name that is not one fails at once: `holocron run
<old>` answers `unknown task "<old>" (the task ids are ...)` with the list of every id and exits non-zero, and a `tasks:`
entry that is not a flat id is a `doctor ci` problem and an `unknown-tasks` result in Sentinel's config validation. There
is no table that says what an old name became (the old-to-new map stays in spec `ci-flat-task-vocabulary`). The ids a
manifest may list that have a caller but no registry entry (`label`, `greet`, `mark-stale`, `update-deps`, `annotate`)
are `WORKFLOW_ONLY_TASKS` (`vocabulary/known-tasks/`), and `KNOWN_TASKS` is the registry's ids plus those. The thin
callers, workflow names and check contexts are the flat ids, as described above. `validate` is a suite of two probe tasks, `validate:specs`
(`probe specs check`) and `validate:docs` (`probe docs validate`), each with its own reusable workflow, caller and
check (`validate:specs / Validate ADRs and specs`, `validate:docs / Validate docs`), and a third,
package-scoped leaf with no workflow, `validate:plugin` (the plugins' own script). The sub-job mechanism (`jobs:`,
`retiredJobs`, the `Conclusion` aggregator) is gone (#1622). A `tasks:` list names each leaf it wants
(`validate:specs`, `validate:docs`); `validate` alone is the suite, not a task. `RESERVED_SCRIPT_NAMES`
and `PNPM_BUILTIN_COMMANDS` list the npm lifecycle words no task may take and the pnpm built-ins that need
`pnpm run <script>`. `measure` is the fifth suite (#2070): `measure:docs` (`probe docs coverage`, the `documentation`
Codecov flag) and `measure:bundle` (the bundle upload), each with its own reusable (`measure-docs.yml`,
`measure-bundle.yml`, sources `ci/workflows/measure/`), caller and check (`measure:docs / Measure documentation
coverage`, `measure:bundle / Upload bundle stats to Codecov`). The old hyphen ids `measure-docs` and `measure-bundle`
are no longer accepted either.
