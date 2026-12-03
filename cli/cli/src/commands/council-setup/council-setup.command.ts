import { join } from "node:path";

import { findRootSync } from "@theholocron/fs-utils";
import type { Argv, CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import type { GlobalArgs } from "../global-args/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { tokenContext } from "../token-context/index.js";
import { runCouncilSetup } from "./run-council-setup/index.js";

type Args = GlobalArgs & { vault?: string; yes?: boolean };

export const councilSetupCommand: CommandModule<GlobalArgs, Args> = {
	command: "council",
	describe: "Install or update the Council Obsidian plugin in a vault (its built files, copied; never deleted)",
	builder: (y: Argv<GlobalArgs>) =>
		y
			.option("vault", {
				type: "string",
				describe: "The Obsidian vault folder (default: the folder of the configured ideas provider)",
			})
			.option("yes", {
				type: "boolean",
				describe: "Copy without asking (required without a terminal)",
			}),
	handler: async (argv) => {
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const root = findRootSync(argv.cwd, "pnpm-workspace.yaml", { fallback: "start" }) as string;
		const report = await runCouncilSetup({
			loaded,
			context: { repoRoot: argv.cwd, dryRun: argv.dryRun, ...tokens, org: resolveOrg(argv, loaded.resolved) },
			councilDir: join(root, "apps", "council"),
			...(argv.vault ? { vault: argv.vault } : {}),
			...(argv.yes ? { yes: true } : {}),
		});
		if (report.status === "fail") process.exitCode = 1;
	},
};
