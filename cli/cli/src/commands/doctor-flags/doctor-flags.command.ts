import type { CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import { type GlobalArgs } from "../global-args/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { tokenContext } from "../token-context/index.js";
import { runDoctorFlags } from "./doctor-flags.js";

export const doctorFlagsCommand: CommandModule<GlobalArgs, GlobalArgs> = {
	command: "flags",
	describe:
		"Compare the feature flags each app declares with what the provider holds: missing, different, bad access (read-only)",
	handler: async (argv) => {
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const report = await runDoctorFlags({
			loaded,
			context: { repoRoot: argv.cwd, dryRun: false, ...tokens, org: resolveOrg(argv, loaded.resolved) },
		});
		if (report.status === "fail") process.exitCode = 1;
	},
};
