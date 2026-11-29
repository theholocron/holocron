import { confirm } from "@inquirer/prompts";
import { promptForPositionals } from "@theholocron/kyber/prompts";
import type { Argv, CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { getEntry } from "../../interactive-menu/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import type { GlobalArgs } from "../global-args/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { tokenContext } from "../token-context/index.js";
import { runApiTokenNew } from "./index.js";

/** The arguments of `holocron new api-token`. */
export interface ApiTokenNewArgs extends GlobalArgs {
	provider?: string;
	env: string;
	name?: string;
	expiresIn?: number;
	yes: boolean;
}

const apiTokenNewArgs = (y: Argv<GlobalArgs>): Argv<ApiTokenNewArgs> =>
	y
		.positional("provider", { type: "string", describe: "Which provider makes the token (cloudflare, vercel)" })
		.option("env", {
			type: "string",
			demandOption: true,
			describe: "The layer that will hold the token: local, dev, ci, prod or preview",
		})
		.option("name", {
			type: "string",
			describe: "The name the vendor shows (default holocron-<provider>-<layer>-<date>)",
		})
		.option("expires-in", {
			type: "number",
			describe:
				"Days until the token stops working, where the vendor enforces one (default: the declared rotation)",
		})
		.option("yes", {
			type: "boolean",
			default: false,
			describe: "Do not ask before making the token (required without a terminal)",
		});

export const apiTokenNewCommand: CommandModule<GlobalArgs, ApiTokenNewArgs> = {
	command: "api-token [provider]",
	describe: "Make a token through a provider's own API and hand it to the private import file",
	builder: apiTokenNewArgs,
	handler: async (argv) => {
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		const [provider] = await promptForPositionals(getEntry("new api-token"), argv);
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const report = await runApiTokenNew({
			loaded,
			context: { repoRoot: argv.cwd, dryRun: argv.dryRun, ...tokens, org: resolveOrg(argv, loaded.resolved) },
			provider,
			layer: argv.env,
			...(argv.name ? { name: argv.name } : {}),
			...(argv.expiresIn === undefined ? {} : { expiresInDays: argv.expiresIn }),
			yes: argv.yes,
			// Only a terminal can be asked; without one `--yes` is required.
			...(process.stdin.isTTY === true
				? { confirm: (message: string) => confirm({ message, default: false }) }
				: {}),
		});
		if (report.status === "fail") process.exitCode = 1;
	},
};
