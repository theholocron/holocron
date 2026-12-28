/**
 * `holocron update flag <app> <key> --env <environment> --value <value>` — the one command that changes a live value.
 *
 * It reads the flag first, checks the value is of the flag's type and among its allowed values, prints the old and the
 * new value and asks. For `production` it **always asks, and `--yes` does not skip it**; with no terminal it refuses
 * rather than going ahead. For any other environment `--yes` skips the question. `--dry-run` prints the change and
 * writes nothing. Setting the value an environment already serves changes nothing.
 */

import { NonInteractiveError } from "@theholocron/kyber/ui";

import { hasFlagValue, sameFlagValue, showFlagValue } from "../../../flags/flag-values/index.js";
import { parseFlagValue } from "../../../flags/parse-flag-value/index.js";
import { getLogger } from "../../../observability/logger/index.js";
import { findApp, openFlags } from "../../flags-target/index.js";
import type { RunUpdateFlagInput, UpdateFlagReport } from "./run-update-flag.type.js";

const PRODUCTION = "production";

export async function runUpdateFlag(input: RunUpdateFlagInput): Promise<UpdateFlagReport> {
	/* v8 ignore next -- the console is only used outside tests, which inject `print` */
	const print = input.print ?? ((line: string) => console.log(line));
	/* v8 ignore next -- a default or a case the callers never leave out */
	const logger = input.logger ?? getLogger();
	const fail = (message: string): UpdateFlagReport => {
		print(`  ${message}`);
		return { status: "fail", message };
	};
	const app = findApp(input.loaded, input.app);
	if (!app) return fail(`no app named ${input.app} in \`apps\``);
	const opened = await openFlags({
		loaded: input.loaded,
		context: input.context,
		command: "update flag",
		/* v8 ignore next -- a default or a case the callers never leave out */
		...(input.loader ? { loader: input.loader } : {}),
	});
	if (!opened.flags) {
		print(`  ${opened.reason}`);
		/* v8 ignore next -- a default or a case the callers never leave out */
		return { status: "skip", ...(opened.reason ? { message: opened.reason } : {}) };
	}
	const flags = opened.flags;
	if (!flags.environments().includes(input.environment)) {
		return fail(
			`${input.environment} is not an environment of the provider; it has ${flags.environments().join(", ")}`
		);
	}
	const flag = (await flags.listFlags(app.name)).find((f) => f.key === input.key);
	if (!flag) return fail(`${app.name} has no flag ${input.key} at the provider`);
	if (flag.archived) return fail(`${input.key} is archived; restore it at the provider first`);

	let value;
	try {
		value = parseFlagValue(flag.type, input.value);
	} catch (error) {
		return fail((error as Error).message);
	}
	if (!hasFlagValue(flag.values, value)) {
		return fail(
			`${showFlagValue(value)} is not one of the allowed values: ${flag.values.map(showFlagValue).join(", ")}`
		);
	}

	const old = flag.current[input.environment];
	print(`${app.name}/${flag.key} in ${input.environment}`);
	print(`  old  ${showFlagValue(old)}`);
	print(`  new  ${showFlagValue(value)}`);
	if (old !== undefined && sameFlagValue(old, value)) {
		print("  already serves that value; nothing to change");
		return { status: "unchanged" };
	}
	if (input.context.dryRun) {
		print("  dry run; nothing written");
		return { status: "dry-run" };
	}

	const production = input.environment === PRODUCTION;
	if (production || !input.yes) {
		if (!input.confirm) {
			throw new NonInteractiveError(
				production
					? "changing production always asks, so it needs a terminal (--yes does not skip it)"
					: "pass --yes to change the value without a terminal"
			);
		}
		const question = production
			? `Change ${flag.key} in PRODUCTION from ${showFlagValue(old)} to ${showFlagValue(value)}?`
			: `Change ${flag.key} in ${input.environment} from ${showFlagValue(old)} to ${showFlagValue(value)}?`;
		if (!(await input.confirm(question))) {
			print("  cancelled; nothing written");
			return { status: "cancelled" };
		}
	}

	try {
		await flags.setValue(app.name, flag.key, input.environment, value);
	} catch (error) {
		return fail((error as Error).message);
	}
	print(`  ${input.environment} now serves ${showFlagValue(value)}`);
	logger.info({ app: app.name, key: flag.key, environment: input.environment }, "update flag");
	return { status: "ok" };
}
