import { describeError } from "@theholocron/kyber/ui";
import type { Argv, CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import type { GlobalArgs } from "../global-args/index.js";
import {
	addIssueFieldOptions,
	type IssueFieldArgs,
	readIssueFieldArgs,
} from "../issue-fields/add-issue-field-options/index.js";
import { kindProblem } from "../issue-fields/issue-kinds/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { tokenContext } from "../token-context/index.js";
import { readIssueBody } from "./read-issue-body/index.js";
import { runIssueCreate } from "./run-issue-create/index.js";

type Args = GlobalArgs &
	IssueFieldArgs & {
		title: string;
		body?: string;
		bodyFile?: string;
		label?: string[];
		assignee?: string[];
		milestone?: string;
		repo?: string;
		yes?: boolean;
	};

/** `owner/name`, one slash and nothing else a repository name cannot hold. */
const REPO_FORM = /^[\w.-]+\/[\w.-]+$/;

export const issueCreateCommand: CommandModule<GlobalArgs, Args> = {
	command: "issue <title>",
	describe: "File an issue in the repo's tracker",
	builder: (y: Argv<GlobalArgs>) =>
		addIssueFieldOptions(y)
			.positional("title", { type: "string", demandOption: true, describe: "The issue's title" })
			.option("body", { type: "string", describe: "The issue's text" })
			.option("body-file", {
				type: "string",
				describe: "Read the issue's text from a file (`-` for standard input)",
				conflicts: "body",
			})
			.option("label", { type: "string", array: true, describe: "A label to put on it (repeatable)" })
			.option("assignee", {
				type: "string",
				array: true,
				describe: "A person to assign, by login; `me` is you (repeatable)",
			})
			.option("milestone", { type: "string", describe: "The milestone: its number or its exact title" })
			.option("repo", {
				type: "string",
				describe: "File it in this repo (`owner/name`) instead of the one the command runs in",
			})
			.option("yes", { type: "boolean", describe: "File without asking (required without a terminal)" }),
	handler: async (argv) => {
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		if (argv.repo && !REPO_FORM.test(argv.repo)) {
			console.error(`--repo takes owner/name, not "${argv.repo}"`);
			process.exitCode = 1;
			return;
		}
		if (argv.repo && argv.area?.length) {
			console.error(
				`--area names this repo's areas, so it cannot go with --repo ${argv.repo}; add the label with --label`
			);
			process.exitCode = 1;
			return;
		}
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const problem = kindProblem(argv.type, loaded.resolved.issueTypes);
		if (problem) {
			console.error(problem);
			process.exitCode = 1;
			return;
		}
		let body = argv.body;
		if (argv.bodyFile) {
			try {
				body = readIssueBody(argv.bodyFile, argv.cwd);
			} catch (err) {
				console.error(`Could not read ${argv.bodyFile}: ${describeError(err)}`);
				process.exitCode = 1;
				return;
			}
		}
		const report = await runIssueCreate({
			title: String(argv.title),
			loaded,
			context: {
				repoRoot: argv.cwd,
				dryRun: argv.dryRun,
				...tokens,
				org: resolveOrg(argv, loaded.resolved),
				...(argv.repo ? { repo: argv.repo } : {}),
			},
			...(argv.repo ? { repo: argv.repo } : {}),
			...(body ? { body } : {}),
			...(argv.assignee ? { assignees: argv.assignee.map(String) } : {}),
			...(argv.label ? { labels: argv.label.map(String) } : {}),
			...(argv.milestone ? { milestone: String(argv.milestone) } : {}),
			...readIssueFieldArgs(argv),
			...(argv.yes ? { yes: true } : {}),
		});
		if (report.status === "fail") process.exitCode = 1;
	},
};
