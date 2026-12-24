---
title: Overview
description: A CLI template built on the adapter pattern: one command per file over a domain interface and an adapter, soft-skip when a dependency is missing, idempotent steps.
---

A CLI template built on the adapter pattern: one command per file over a domain interface and an adapter, soft-skip when a dependency is missing, idempotent steps.

## The pattern

- **Domain interface** (`src/domain/`): what a command needs from the outside world, in the command's own terms.
- **Adapter** (`src/adapters/`): the one file that knows a vendor's API; throws `ProviderApiError` for every failure.
- **`Adapters` factory** (`src/config.ts`): builds an adapter lazily from the environment variables it needs, and throws `MissingConfigError` when one is unset.
- **Command** (`src/commands/`): one file per command, over `Adapters` and `Io` only.
- **`Io`** (`src/output.ts`): the one place that prints, so a test captures output instead of printing.
- **Fake adapter** (`src/__tests__/`): an in-memory implementation of the interface, so no test touches the network.

Two rules: soft-skip over hard-fail when a dependency is missing or optional, and every step idempotent (check, then create; "already exists" and `409` are success).

## Installation

```bash
npm install --global @theholocron/cli-adapter-template
```

## Usage

```bash
cli-adapter-template --help
cli-adapter-template ensure item my-item
cli-adapter-template ensure item my-item --json
cli-adapter-template ensure item my-item --require
```

## Environment Variables

Copy `.env.example` to `.env`. The keys in it are the names the CLI reads.

| Variable            | Default                      | Description                                         |
| ------------------- | ---------------------------- | --------------------------------------------------- |
| `EXAMPLE_API_TOKEN` | -                            | Token of the example registry; unset skips the step |
| `EXAMPLE_API_URL`   | `https://api.example.com/v1` | Base URL of the registry API                        |
