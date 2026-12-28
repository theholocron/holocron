/**
 * `holocron list flags [app]` — each flag of an app with the value every environment serves now, read from the `flags`
 * provider. Read-only. Flag values carry no secret, so they are printed in full.
 */

import { describeError } from "@theholocron/kyber/ui";

import { showFlagValue } from "../../../flags/flag-values/index.js";
import { getLogger } from "../../../observability/logger/index.js";
import { appsWithFlags, findApp, openFlags } from "../../flags-target/index.js";
import type { ListFlagsReport, RunListFlagsInput } from "./run-list-flags.type.js";

export async function runListFlags(input: RunListFlagsInput): Promise<ListFlagsReport> {
	/* v8 ignore next -- the console is only used outside tests, which inject `print` */
	const print = input.print ?? ((line: string) => console.log(line));
	/* v8 ignore next -- a default or a case the callers never leave out */
	const logger = input.logger ?? getLogger();
	const apps = input.app === undefined ? appsWithFlags(input.loaded) : [findApp(input.loaded, input.app)];
	if (apps.some((a) => a === undefined)) {
		print(`  no app named ${input.app} in \`apps\``);
		return { status: "fail", reason: `no app named ${input.app}` };
	}
	if (apps.length === 0) {
		print("  no app declares `flags`");
		return { status: "skip", reason: "no app declares `flags`" };
	}
	const opened = await openFlags({
		loaded: input.loaded,
		context: input.context,
		command: "list flags",
		/* v8 ignore next -- a default or a case the callers never leave out */
		...(input.loader ? { loader: input.loader } : {}),
	});
	if (!opened.flags) {
		print(`  ${opened.reason}`);
		/* v8 ignore next -- a default or a case the callers never leave out */
		return { status: "skip", ...(opened.reason ? { reason: opened.reason } : {}) };
	}
	const environments = opened.flags.environments();
	let failed = false;
	for (const app of apps) {
		/* v8 ignore next -- a default or a case the callers never leave out */
		if (!app) continue;
		print(app.name);
		try {
			const held = await opened.flags.listFlags(app.name);
			const live = held.filter((f) => !f.archived);
			if (live.length === 0) print("  no flags");
			for (const flag of live) {
				const values = environments.map((e) => `${e}=${showFlagValue(flag.current[e])}`).join("  ");
				print(`  ${flag.key}  (${flag.type})  ${values}`);
			}
		} catch (error) {
			failed = true;
			print(`  could not read the flags: ${describeError(error)}`);
		}
	}
	logger.info({ failed }, "list flags");
	return { status: failed ? "fail" : "ok" };
}
