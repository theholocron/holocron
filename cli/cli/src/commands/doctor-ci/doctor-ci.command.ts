import type { Argv, CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import type { GlobalArgs } from "../global-args/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { tokenContext } from "../token-context/index.js";
import { runDoctorCi } from "./doctor-ci.js";

type Args = GlobalArgs & { shadow?: boolean; limit?: number; remote?: boolean; scan?: boolean };

export const doctorCiCommand: CommandModule<GlobalArgs, Args> = {
	command: "ci",
	describe:
		"Check the repo against the flat task vocabulary: aliases, caller names, the ci aggregate, home (read-only)",
	builder: (y: Argv<GlobalArgs>) =>
		y
			.option("shadow", {
				type: "boolean",
				describe:
					"Also compare Sentinel's shadow aggregate (ci / Required checks (sentinel)) with the Actions one on the newest pull requests (reads through `source`)",
			})
			.option("remote", {
				type: "boolean",
				describe:
					"Also check the hosted files over the network: the ci-v1 tag, and every file and action the workflows name at it (public URLs, no token)",
			})
			.option("scan", {
				type: "boolean",
				describe:
					"Also list the org's repositories that still call a theholocron/.github reusable (clones every repository with gh; not part of doctor --all)",
			})
			.option("limit", {
				type: "number",
				describe: "With --shadow: how many of the newest pull requests to read (default 40)",
			}),
	handler: async (argv) => {
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		// Only the shadow comparison and a side-by-side CircleCI config read through a provider, so only they need a token.
		const provider = Boolean(argv.shadow) || loaded.resolved.ci?.circleci?.mode === "side-by-side";
		const tokens = provider ? tokenContext(argv.token) : {};
		if (!tokens) return;
		const report = await runDoctorCi({
			loaded,
			context: {
				repoRoot: argv.cwd,
				...tokens,
				...(provider || argv.scan ? { org: resolveOrg(argv, loaded.resolved) } : {}),
			},
			...(argv.shadow ? { shadow: true } : {}),
			...(argv.remote ? { remote: true } : {}),
			...(argv.scan ? { scan: true } : {}),
			...(argv.limit !== undefined ? { shadowLimit: Number(argv.limit) } : {}),
		});
		if (report.status === "fail") process.exitCode = 1;
	},
};
