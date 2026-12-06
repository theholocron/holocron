import { existsSync } from "node:fs";

import type { CommandModule } from "yargs";

import { reportError } from "../../observability/logger/index.js";
import { type GlobalArgs } from "../global-args/index.js";
import { ScopeError } from "../rename-scope/index.js";
import { tokenContext } from "../token-context/index.js";
import { NewError, runNew } from "./index.js";
import { type NewRepoArgs, newRepoArgs } from "./new-repo.args.js";
import { askNewRepoAnswers } from "./new-repo-wizard.js";

export const newRepoCommand: CommandModule<GlobalArgs, NewRepoArgs> = {
	command: "repo [type] [name]",
	describe:
		"Scaffold a new repo from a GitHub template (e.g. cli, react, nextjs, node, monorepo, monorepo-react, base)",
	builder: newRepoArgs,
	handler: async (argv) => {
		try {
			// Whether the repo is public is never guessed: a flag, or a person at a terminal who is asked. Checked first, so a
			// run that cannot be asked stops before it touches anything, a dry run included.
			if (argv["open-source"] === undefined && process.stdin.isTTY !== true) {
				reportError("new: say whether the repo is public: pass --open-source or --no-open-source");
				process.exitCode = 1;
				return;
			}
			if (argv.dir !== undefined && !existsSync(argv.dir)) {
				reportError(`new: --dir ${argv.dir} does not exist; make the folder first`);
				process.exitCode = 1;
				return;
			}
			const tokens = tokenContext(argv.token);
			if (!tokens) return;
			const adminToken = tokens.cliTokens?.["github"] ?? tokens.cliToken;

			const answers = await askNewRepoAnswers(argv);
			const { type, name, description, homepage, vaultProvider, vaultProject, vaultConfig, deploymentProvider } =
				answers;
			const {
				agent,
				runtimeEnvironment,
				topics,
				protection,
				openSource,
				usesExternalPackages,
				skills,
				isTemplate,
			} = answers;
			if (!type) {
				reportError("new: template type is required");
				process.exitCode = 1;
				return;
			}
			if (!name) {
				reportError("new: repo name is required");
				process.exitCode = 1;
				return;
			}

			const report = await runNew({
				type,
				name,
				description: description || undefined,
				homepage,
				vaultProvider: (vaultProvider as "doppler" | "1password" | "infisical" | "none") ?? "none",
				vaultProject,
				vaultConfig,
				deploymentProvider: (deploymentProvider as "vercel" | "none") ?? "none",
				agent: (agent as "claude" | "none") ?? "claude",
				runtimeEnvironment: (runtimeEnvironment as "node" | "browser" | "universal" | "none") ?? "node",
				protection: protection ?? "strict",
				openSource,
				usesExternalPackages: usesExternalPackages ?? true,
				topics,
				skills,
				isTemplate,
				org: argv.org,
				scope: argv.scope,
				token: adminToken,
				dryRun: argv.dryRun,
				noVerify: !argv.verify,
				cwd: argv.dir ?? argv.cwd,
				configDir: argv.cwd,
			});
			if (report.status === "fail") process.exitCode = 1;
		} catch (err) {
			if (err instanceof NewError || err instanceof ScopeError) {
				reportError(`new: ${err.message}`);
				process.exitCode = 1;
				return;
			}
			throw err;
		}
	},
};
