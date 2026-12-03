# Flat task ids

**Flat task ids** (#1615, phase A of epic #1612, spec `ci-flat-task-vocabulary`). The astromech registry (`TASKS`) is
keyed by flat, verb-first ids: `<verb>`, `<verb>-<object>` or `<suite>:<leaf>` (`typecheck`, `build`, `test:unit`,
`lint:code`, `deploy-preview`, `release`). A suite (`test`, `lint`, `scan`) is declared by the `suite` field of its leaves,
never an id; `holocron run test` runs the leaves the repo's `tasks:` lists, in registry order, `holocron run test unit`
and `test:unit` run one (`resolveWords()`: words joined with `:`, longest match wins, the rest is the `[job]`
argument). `format` is prettier only: it writes, `--check` (the registry's `checkArgs`) reads, and `holocron run ci`
runs it read-only. `LEGACY_NAMES` maps every old dotted name to its successors (`sourceQuality.formatting` to <!-- holocron-allow-old-name -->
`lint:editorconfig`, `lint:markdown` and `format --check`); `holocron run`, `tasks:` and the manifest consumers
(`isTask()`, `resolveTaskName()`) accept both and the runner prints a deprecation notice on stderr. A manifest spelled with
either name generates the same files, reached through `workflowKey()` / `legacyName()` (`probe generated check`
proves it). Phase A changed no generated file; the later phases moved the thin callers, workflow names and check
contexts to the flat ids, as described above. `validate` is a suite of two probe tasks, `validate:specs`
(`probe specs check`) and `validate:docs` (`probe docs validate`), each with its own reusable workflow, caller and
check (`validate:specs / Validate ADRs and specs`, `validate:docs / Validate docs`), and a third,
package-scoped leaf with no workflow, `validate:plugin` (the plugins' own script). The sub-job mechanism (`jobs:`,
`retiredJobs`, the `Conclusion` aggregator) is gone (#1622). `validate` and `platform.repoValidation` in a `tasks:` list <!-- holocron-allow-old-name -->
are aliases for both leaves (`workflowKeys()` writes one caller each; a repo still on the legacy gate gets the one
`platform.repoValidation.yml` caller, which the frozen reusable answers for both). `RESERVED_SCRIPT_NAMES`
and `PNPM_BUILTIN_COMMANDS` list the npm lifecycle words no task may take and the pnpm built-ins that need
`pnpm run <script>`. `measure` is the fifth suite (#2070): `measure:docs` (`probe docs coverage`, the `documentation`
Codecov flag) and `measure:bundle` (the bundle upload), each with its own reusable (`measure-docs.yml`,
`measure-bundle.yml`, sources `ci/workflows/measure/`), caller and check (`measure:docs / Measure documentation
coverage`, `measure:bundle / Upload bundle stats to Codecov`). The hyphen ids `measure-docs` and `measure-bundle` are <!-- holocron-allow-old-name -->
deprecated aliases in `LEGACY_NAMES` (the `tasks:` notice applies; they generate the same files, and `isLegacySpelling()`
treats them as the flat ids since their script spelling is the same); the legacy gate keeps the old caller names
through `LEGACY_CALLERS`, now keyed by the colon ids.
