import type { Argv, CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import type { GlobalArgs } from "../global-args/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { tokenContext } from "../token-context/index.js";
import { runProvider } from "./provider.js";
import type { ProviderArgs } from "./provider.type.js";
import { readWithOptions } from "./read-with-options/index.js";

const providerArgs = (y: Argv<GlobalArgs>): Argv<ProviderArgs> =>
	y
		.positional("provider", {
			type: "string",
			describe: "Which provider (omit to list the ones that offer setup, doctor or whoami)",
		})
		.positional("action", {
			type: "string",
			describe: "`setup`, `doctor`, `whoami`, `token` or `revoke` (omit to list the provider's)",
		})
		.positional("id", {
			type: "string",
			describe:
				"`revoke`: the vendor's id for the token to delete (what minting and `whoami` print), never its value",
		})
		.option("with", {
			type: "string",
			array: true,
			describe:
				"The provider's options when the config does not name it (or to override its entry): a `key=value` pair, " +
				"or a `.json`, `.ts` or `.js` file holding the options object; repeat to add more, a later one wins",
		})
		.option("env", {
			type: "string",
			describe: "`token`: the layer that will hold the new token: local, dev, ci, prod or preview",
		})
		.option("name", {
			type: "string",
			describe: "`token`: the name the vendor shows (default holocron-<provider>-<layer>-<date>)",
		})
		.option("expires-in", {
			type: "number",
			describe:
				"`token`: days until the token stops working, where the vendor enforces one (default: the declared rotation)",
		})
		.option("yes", {
			type: "boolean",
			default: false,
			describe: "Run `setup`, `token` or `revoke` without asking first (required without a terminal)",
		});

export const providerCommand: CommandModule<GlobalArgs, ProviderArgs> = {
	command: "provider [provider] [action] [id]",
	describe: "Set up or check what only one provider has, from its block of holocron.config or --with",
	builder: providerArgs,
	handler: async (argv) => {
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		const options = await readWithOptions(argv.with, argv.cwd);
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const report = await runProvider({
			loaded,
			context: { repoRoot: argv.cwd, dryRun: argv.dryRun, ...tokens, org: resolveOrg(argv, loaded.resolved) },
			...(argv.provider ? { provider: argv.provider } : {}),
			...(argv.action ? { action: argv.action } : {}),
			...(argv.id ? { tokenId: argv.id } : {}),
			...(options ? { options } : {}),
			...(argv.env ? { env: argv.env } : {}),
			...(argv.name ? { name: argv.name } : {}),
			...(argv.expiresIn === undefined ? {} : { expiresInDays: argv.expiresIn }),
			yes: argv.yes,
		});
		if (report.status === "fail") process.exitCode = 1;
	},
};
