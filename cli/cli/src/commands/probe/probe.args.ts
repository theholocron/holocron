import type { Argv } from "yargs";

import type { GlobalArgs } from "../global-args/index.js";

export interface ProbeArgs extends GlobalArgs {
	provider?: string;
	probe?: string;
	args?: string[];
	/** What follows a bare `--` (the parser is set to `populate--`): the probe's own options. */
	"--"?: Array<string | number>;
	lcov?: string;
	only?: string[];
	copy?: boolean;
	environment?: string;
	/** `probe usage --vercel`: one flag per provider the `usage` probes cover. */
	vercel?: boolean;
	/** `probe usage`: where the period starts (`2026-11-01` or `30d`). */
	since?: string;
	/** `probe usage`: print JSON instead of the tables. */
	json?: boolean;
	yes: boolean;
}

/**
 * Shown in `holocron probe --help`: how a probe about a token (`cloudflare token`) picks the token it checks, so the
 * run itself prints only the result.
 */
export const TOKEN_PROBE_HELP = [
	"Probes about a token (for example `holocron probe cloudflare token`) check a token. The first of these that applies picks it:",
	[
		"- --token <provider>=<value>: that token (a bare --token <value> goes to every provider).",
		"- --environment <layer or name>: every token the provider declares that the vault Environment holds, one after another, each under its variable name.",
		"- On a terminal, with neither: a question, which asks for the configured token, an Environment or a pasted token.",
		"- Otherwise: the token the provider normally resolves.",
	].join("\n"),
	"--environment takes a layer (local, dev, ci or prod, which is this repo's `<org/repo> - <layer>`) or an Environment the config already names; anything else is refused. `local` is read over `dev`, as the CLI reads it.",
	"A token read from a layer is checked against what that layer's token should carry (the permission table in the tokens docs): what it should have must be there and what it should not have must not be. A declared token the Environment does not hold is skipped, and fails when that layer is meant to hold it. Any other token is only described. The Environment also supplies the plugin's own visible (not concealed) values for the run, such as a dataset or an account id, ahead of this machine's; what it does not hold comes from the machine as usual. A token or a value is never printed.",
].join("\n\n");

export const probeArgs = (y: Argv<GlobalArgs>): Argv<ProbeArgs> =>
	y
		.positional("provider", {
			type: "string",
			describe: "Which provider's probes (omit to list them all)",
		})
		.positional("probe", {
			type: "string",
			describe: "Which probe to run (omit to list the provider's)",
		})
		.positional("args", {
			type: "string",
			array: true,
			describe: "Arguments for the probe (`probe deps who <name>`)",
		})
		.option("lcov", {
			type: "string",
			describe: "Also write the coverage a `docs` probe measures to this lcov file (relative to the repo root)",
		})
		.option("only", {
			type: "string",
			array: true,
			nargs: 1,
			describe: "`1password export-environment`: export only this variable; repeat for more",
		})
		.option("copy", {
			type: "boolean",
			describe: "`1password export-environment`: put the variables on the clipboard instead of a file",
		})
		.option("environment", {
			type: "string",
			describe:
				"A probe about a token (`cloudflare token`): check every token of the provider held in this vault Environment (a layer such as `ci` or `dev`, or a name), with its visible values (a dataset, an account id) used first",
		})
		.option("vercel", {
			type: "boolean",
			describe:
				"`probe usage`: what Vercel costs, by service and by day (one flag for each provider the usage probes cover)",
		})
		.option("since", {
			type: "string",
			describe:
				"`probe usage`: where the period starts, a date (2026-11-01) or a number of days (30d); default 30d",
		})
		.option("json", {
			type: "boolean",
			describe: "`probe usage`: print one JSON document instead of the tables",
		})
		.option("yes", {
			type: "boolean",
			default: false,
			describe: "Run a probe that changes things without asking first (required without a terminal)",
		})
		.epilogue(TOKEN_PROBE_HELP);
