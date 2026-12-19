import type { Argv, CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import type { GlobalArgs } from "../global-args/index.js";
import { tokenContext } from "../token-context/index.js";
import { runCheckRelease } from "./run-check-release/index.js";

type Args = GlobalArgs & {
	branch?: string;
	watch?: boolean;
	timeout?: number;
	interval?: number;
	fetch?: boolean;
	json?: boolean;
	commits?: boolean;
};

export const checkReleaseCommand: CommandModule<GlobalArgs, Args> = {
	command: "release",
	describe:
		"Show what the next release of each version group holds and where each one is: nothing, not started, pending, released or failed (read-only)",
	builder: (y: Argv<GlobalArgs>) =>
		y
			.option("branch", {
				type: "string",
				describe: "The release branch to read (default main; alpha reads the prerelease channel)",
			})
			.option("watch", {
				type: "boolean",
				describe: "Read again until every group is released, has nothing to release or has failed",
			})
			.option("timeout", { type: "number", describe: "With --watch: how many minutes to wait (default 60)" })
			.option("interval", { type: "number", describe: "With --watch: seconds between reads (default 30)" })
			.option("fetch", { type: "boolean", describe: "Run `git fetch --tags` first (--watch always does)" })
			.option("json", { type: "boolean", describe: "Print the report as JSON" })
			.option("commits", { type: "boolean", describe: "List the commits that count under each group" }),
	handler: async (argv) => {
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const report = await runCheckRelease({
			loaded,
			context: { repoRoot: argv.cwd, dryRun: argv.dryRun, ...tokens },
			...(argv.branch ? { branch: argv.branch } : {}),
			...(argv.watch ? { watch: true } : {}),
			...(argv.timeout !== undefined ? { timeoutMinutes: Number(argv.timeout) } : {}),
			...(argv.interval !== undefined ? { intervalSeconds: Number(argv.interval) } : {}),
			...(argv.fetch ? { fetch: true } : {}),
			...(argv.json ? { json: true } : {}),
			...(argv.commits ? { commits: true } : {}),
		});
		if (report.status === "fail") process.exitCode = 1;
	},
};
