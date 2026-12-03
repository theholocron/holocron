import { confirm } from "@inquirer/prompts";
import type { Argv, CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import type { GlobalArgs } from "../global-args/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { tokenContext } from "../token-context/index.js";
import { runRotateTokens } from "./rotate-tokens.js";

/** The arguments of `holocron rotate tokens`. */
export interface RotateTokensArgs extends GlobalArgs {
	env?: string[];
	yes: boolean;
}

export const rotateTokensCommand: CommandModule<GlobalArgs, RotateTokensArgs> = {
	command: "tokens",
	describe: "Replace the tokens `doctor tokens` reports as due, for the providers that can make one",
	builder: (y: Argv<GlobalArgs>): Argv<RotateTokensArgs> =>
		y
			.option("env", {
				type: "string",
				array: true,
				describe: "Only the tokens held in this layer (local, dev, ci, prod, preview); repeat for more",
			})
			.option("yes", {
				type: "boolean",
				default: false,
				describe: "Replace without asking (required without a terminal)",
			}),
	handler: async (argv) => {
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const report = await runRotateTokens({
			loaded,
			context: { repoRoot: argv.cwd, dryRun: argv.dryRun, ...tokens, org: resolveOrg(argv, loaded.resolved) },
			...(argv.env && argv.env.length > 0 ? { layers: argv.env } : {}),
			yes: argv.yes,
			// Only a terminal can be asked; without one `--yes` is required.
			...(process.stdin.isTTY === true
				? { confirm: (message: string) => confirm({ message, default: false }) }
				: {}),
		});
		if (report.status === "fail") process.exitCode = 1;
	},
};
