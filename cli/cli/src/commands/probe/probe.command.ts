import type { CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { buildProbeMenuEntries, launchMenu } from "../../interactive-menu/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import { type GlobalArgs } from "../global-args/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { tokenContext } from "../token-context/index.js";
import { type ProbeArgs, probeArgs } from "./probe.args.js";
import { runProbeCommand } from "./probe.js";
import { chooseToken } from "./probe-token/index.js";
import { usageSelection } from "./usage/index.js";

export const probeCommand: CommandModule<GlobalArgs, ProbeArgs> = {
	command: "probe [provider] [probe] [args..]",
	describe: "Poke a live provider on purpose: inspect it, or run a proof that cleans up after itself",
	builder: probeArgs,
	handler: async (argv) => {
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const usage = usageSelection(argv);
		const args = [
			...(argv.args ?? []).map(String),
			...usage.args,
			...(argv.only ?? []).flatMap((name) => ["--only", String(name)]),
			...(argv.copy ? ["--copy"] : []),
			// What follows a bare `--` is the probe's own options (`probe github issue-types -- --since 2026-09-01`).
			...(argv["--"] ?? []).map(String),
		];
		// `probe usage --vercel` runs the usage probe of each provider flag given; any other call runs the one probe named.
		let failed = false;
		for (const probe of usage.probes.length > 0 ? usage.probes : [argv.probe]) {
			const report = await runProbeCommand({
				loaded,
				context: {
					repoRoot: argv.cwd,
					dryRun: argv.dryRun,
					...tokens,
					org: resolveOrg(argv, loaded.resolved),
				},
				...(argv.provider ? { provider: argv.provider } : {}),
				...(probe ? { probe } : {}),
				...(args.length ? { args } : {}),
				...(argv.lcov ? { lcov: argv.lcov } : {}),
				dryRun: argv.dryRun,
				yes: argv.yes,
				...(argv.environment ? { environment: argv.environment } : {}),
				// On a terminal, a probe about a token asks which one when neither `--token` nor `--environment` says.
				...(process.stdin.isTTY ? { chooseToken } : {}),
				// On a terminal, `holocron probe` opens a menu of every provider and probe instead of printing them.
				...(process.stdin.isTTY
					? {
							pick: (groups) =>
								launchMenu(buildProbeMenuEntries(groups), argv, {
									pickMessage: "probe — choose a provider:",
									nonInteractiveMessage: "Run `holocron probe` to list the probes.",
									startPath: ["probe"],
								}),
						}
					: {}),
			});
			if (report.status === "fail") failed = true;
		}
		if (failed) process.exitCode = 1;
	},
};
