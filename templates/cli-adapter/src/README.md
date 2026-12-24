# Source

The adapter pattern, one folder each:

- `domain/` - interfaces and domain errors; no vendor code
- `adapters/` - implementations of the interfaces, one per vendor
- `commands/` - one command per file, over `Adapters` and `Io`
- `config.ts` - the `Adapters` factory
- `output.ts` - `Io`, the one place that prints
- `run.ts` - the yargs program and the error-to-exit-code mapping; `cli.ts` is the bin entry
- `__tests__/` - `captureIo()`, `stubFetch()` and the fake adapter

See the README at the repository root for how to add a command.
