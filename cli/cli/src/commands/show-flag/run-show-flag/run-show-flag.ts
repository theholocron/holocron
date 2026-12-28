/**
 * `holocron show flag <app> <key>` — one flag as the `flags` provider holds it: type, description, allowed values and
 * what each environment serves now, and whether the config declares it. Read-only.
 */

import { describeError } from "@theholocron/kyber/ui";

import { showFlagValue } from "../../../flags/flag-values/index.js";
import { getLogger } from "../../../observability/logger/index.js";
import { findApp, openFlags } from "../../flags-target/index.js";
import type { RunShowFlagInput, ShowFlagReport } from "./run-show-flag.type.js";

export async function runShowFlag(input: RunShowFlagInput): Promise<ShowFlagReport> {
	/* v8 ignore next -- the console is only used outside tests, which inject `print` */
	const print = input.print ?? ((line: string) => console.log(line));
	/* v8 ignore next -- a default or a case the callers never leave out */
	const logger = input.logger ?? getLogger();
	const app = findApp(input.loaded, input.app);
	if (!app) {
		print(`  no app named ${input.app} in \`apps\``);
		return { status: "fail", reason: `no app named ${input.app}` };
	}
	const opened = await openFlags({
		loaded: input.loaded,
		context: input.context,
		command: "show flag",
		/* v8 ignore next -- a default or a case the callers never leave out */
		...(input.loader ? { loader: input.loader } : {}),
	});
	if (!opened.flags) {
		print(`  ${opened.reason}`);
		/* v8 ignore next -- a default or a case the callers never leave out */
		return { status: "skip", ...(opened.reason ? { reason: opened.reason } : {}) };
	}
	try {
		const flag = (await opened.flags.listFlags(app.name)).find((f) => f.key === input.key);
		if (!flag) {
			print(`  ${app.name} has no flag ${input.key} at the provider`);
			return { status: "fail", reason: "not found" };
		}
		/* v8 ignore next -- a default or a case the callers never leave out */
		const declared = (app.flags ?? []).some((f) => f.key === input.key);
		print(`${app.name}/${flag.key}  (${flag.type}${flag.archived ? ", archived" : ""})`);
		print(`  description  ${flag.description || "(none)"}`);
		print(`  allowed      ${flag.values.map(showFlagValue).join(", ")}`);
		for (const environment of opened.flags.environments()) {
			print(`  ${environment.padEnd(11)}  ${showFlagValue(flag.current[environment])}`);
		}
		print(`  declared in the config: ${declared ? "yes" : "no"}`);
		logger.info({ app: app.name, key: flag.key }, "show flag");
		return { status: "ok" };
	} catch (error) {
		print(`  could not read the flag: ${describeError(error)}`);
		return { status: "fail", reason: describeError(error) };
	}
}
