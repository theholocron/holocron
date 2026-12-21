import { type InferArgs } from "@theholocron/kyber/flags";
import type { Argv, CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { getLogger } from "../../observability/logger/index.js";
import { PluginLoader } from "../../plugin/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import { type GlobalArgs } from "../global-args/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { tokenContext } from "../token-context/index.js";
import { runScreenshot } from "./screenshot.js";

const screenshotArgs = (y: Argv<GlobalArgs>) =>
	y
		.option("app", { type: "string", describe: "Only this app's pages (a name in `screenshots.apps`)" })
		.option("base-url", {
			type: "string",
			describe: "Open every app at this address instead of the config's (a preview or a dev tunnel)",
		})
		// No `default` on `check` and `body`: yargs counts a default as "set", so `conflicts()` would fail every run.
		.option("check", {
			type: "boolean",
			describe: "Write nothing; fail when a committed screenshot no longer matches its page",
		})
		.option("body", {
			type: "boolean",
			describe: "Put the committed screenshots into the open pull request's body, between markers",
		})
		.option("show-before", {
			type: "boolean",
			default: false,
			describe: "With --body: add a Before column, the file at the base commit",
		})
		.conflicts("check", "body");

type ScreenshotArgs = InferArgs<typeof screenshotArgs>;

export const screenshotCommand: CommandModule<GlobalArgs, ScreenshotArgs> = {
	command: "screenshot",
	describe: "Capture the pages `screenshots` lists into committed files, and show them in the pull request's body",
	builder: screenshotArgs,
	handler: async (argv) => {
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const context = { repoRoot: argv.cwd, dryRun: argv.dryRun, ...tokens, org: resolveOrg(argv, loaded.resolved) };
		const report = await runScreenshot({
			loaded,
			context,
			loader: new PluginLoader(loaded.resolved, context),
			print: (line) => console.log(line),
			logger: getLogger(),
			...(argv.app ? { app: argv.app } : {}),
			...(argv.baseUrl ? { baseUrl: argv.baseUrl } : {}),
			...(argv.check ? { check: true } : {}),
			...(argv.body ? { body: true } : {}),
			...(argv.showBefore ? { showBefore: true } : {}),
		});
		if (report.status === "fail") process.exitCode = 1;
	},
};
