import type { CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import { type GlobalArgs } from "../global-args/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { tokenContext } from "../token-context/index.js";
import { runDoctorTokens } from "./doctor-tokens.js";

type Args = GlobalArgs & { checkWrite?: boolean };

export const doctorTokensCommand: CommandModule<GlobalArgs, Args> = {
	command: "tokens",
	describe:
		"Check every token the plugins declare for a layer has the permissions it should, no more, and is not due for rotation (read-only, goes online)",
	builder: (y) =>
		y.option("check-write", {
			type: "boolean",
			default: false,
			describe:
				"Also try one safe write per permission that has one (an organization secret's readers re-set to the list they already have, no change), so a pass can say write and not only read. Without it nothing is written",
		}),
	handler: async (argv) => {
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const report = await runDoctorTokens({
			loaded,
			context: { repoRoot: argv.cwd, ...tokens, org: resolveOrg(argv, loaded.resolved) },
			...(argv.checkWrite ? { checkWrite: true } : {}),
		});
		if (report.status === "fail") process.exitCode = 1;
	},
};
