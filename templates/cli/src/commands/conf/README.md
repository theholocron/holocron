# Configuration File

An action to interact with the configuration file.

## How Do I Use This?

Run the `--help` or `-h` command to find out how to use the command.

```sh
Usage: tsx ./src/cli.ts conf <command> [options]

Commands:
	tsx ./src/cli.ts conf add <name> <value> [options]
	tsx ./src/cli.ts conf view [name..] [options]

Examples:
	tsx ./src/cli.ts conf add preferences.ignoredFolders build
	tsx ./src/cli.ts conf view
	tsx ./src/cli.ts conf view preferences.debug
```

All [global options](/README.md#options) are supported as well.

## API

### Return

If the command is valid, it exits with `0`. Otherwise, it will exit with `1` code and an error message.

### `add`

Sets `name` to `value` and prints the result. When `name` already holds an array the value is added to it (no duplicates). When it holds an object the command fails: name one of its keys instead (`preferences.debug`).

### `view`

Retrieves and prints the configuration settings based on provided keys or all configurations if no keys are specified.

Takes any number of names. With none, it prints the whole configuration.
