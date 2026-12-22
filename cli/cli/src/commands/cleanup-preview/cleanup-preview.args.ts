import type { InferArgs } from "@theholocron/kyber/flags";
import type { Argv } from "yargs";

import type { DeployArgs } from "../deploy/deploy.args.js";

export const cleanupPreviewArgs = (y: Argv<DeployArgs>) =>
	y
		.positional("pr", {
			type: "number",
			describe: "PR number to clean up",
		})
		.option("project", {
			type: "string",
			demandOption: true,
			describe: "Cloudflare Pages project name (e.g. theholocron-preview)",
		})
		.option("repo", {
			type: "string",
			describe: "GitHub repo as owner/name — defaults to the repo in holocron.config",
		})
		.option("app", {
			type: "string",
			describe:
				"The app folder's name, for a deployment `previewDomain` with <app>: the pull request's preview host is removed with its previews.",
		})
		.option("api-env", {
			type: "string",
			describe:
				"The variable a web or admin preview was pointed at its pull request's API preview with (deploy-preview's api-url-env): its value for the pull request's branch is removed with the previews.",
		})
		.option("closed", {
			type: "boolean",
			default: false,
			describe:
				"The pull request is known to be closed (CI runs on close): skip looking it up, so no source provider is needed.",
		})
		.option("yes", {
			type: "boolean",
			default: false,
			describe:
				"Delete every preview deployment found without asking (for CI). Refuses a pull request that is still open.",
		});

export type CleanupPreviewArgs = InferArgs<typeof cleanupPreviewArgs>;
