import { confirm } from "@inquirer/prompts";
import { createEnvLookup } from "@theholocron/env-utils/lookup";
import type { InferArgs } from "@theholocron/kyber/flags";
import type { Argv, CommandModule } from "yargs";

import { type GlobalArgs } from "../global-args/index.js";
import { approveStages } from "./approve-stages/index.js";
import { resolveOtp } from "./resolve-otp.js";

const env = createEnvLookup();

const publishApproveArgs = (y: Argv<GlobalArgs>) =>
	y
		.option("otp", {
			type: "string",
			describe: "One-time password from your authenticator, handed to every approval. Without it npm asks.",
		})
		.option("yes", {
			type: "boolean",
			default: false,
			describe: "Approve without asking first (required without a terminal)",
		})
		.option("group", { type: "string", describe: "Only this version group's packages: a folder of the repo." })
		.option("package", {
			type: "string",
			array: true,
			describe: "Only this package (repeatable): its name or its folder.",
		})
		.option("exclude-group", {
			type: "string",
			array: true,
			describe: "Everything except this version group (repeatable).",
		});

type PublishApproveArgs = InferArgs<typeof publishApproveArgs>;

export const publishApproveCommand: CommandModule<GlobalArgs, PublishApproveArgs> = {
	command: "approve",
	describe: "Approve the npm stages a first publish left pending",
	builder: publishApproveArgs,
	handler: async (argv) => {
		const otp = resolveOtp(argv.otp, env);
		const terminal = process.stdin.isTTY === true;
		const report = await approveStages({
			cwd: argv.cwd,
			dryRun: argv.dryRun,
			yes: argv.yes,
			...(argv.group ? { group: argv.group } : {}),
			...(argv.excludeGroup?.length ? { excludeGroups: argv.excludeGroup } : {}),
			...(argv.package?.length ? { onlyPackages: argv.package } : {}),
			...(otp ? { otp } : {}),
			...(terminal ? { confirm: (message: string) => confirm({ message, default: false }) } : {}),
		});
		if (report.status === "fail") process.exitCode = 1;
	},
};
