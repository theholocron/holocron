/**
 * `holocron update ci (--backup on|off | --status) [--provider <name>] [--dry-run] [--yes]` (#3176, spec
 * `tech-circleci-ci-provider`, SPEC-0122): the lasting switch for the CircleCI backup run.
 *
 * The switch is the CircleCI project variable `HOLOCRON_CIRCLECI_BACKUP`, which the deciding job of a `side-by-side`
 * config reads. On sets it to `on`; off deletes it, so a project that was never switched and one switched off look the
 * same, and presence is enough to read it back (CircleCI shows a value only masked). A cutover does not depend on it.
 *
 * `--dry-run` prints the request and sends nothing, and needs no token. A change needs `--yes` or an answer; without a
 * terminal that is a `NonInteractiveError`.
 */

import { confirm } from "@inquirer/prompts";
import { BACKUP_VARIABLE } from "@theholocron/astromech";
import {
	type CheckRow,
	describeError,
	NonInteractiveError,
	printCheckRows,
	printCheckSummary,
	style,
	summariseChecks,
} from "@theholocron/kyber/ui";

import { getLogger } from "../../../observability/logger/index.js";
import { type Ci, type CiVariable, PluginLoader } from "../../../plugin/index.js";
import { printCiRequest } from "../../print-ci-request/index.js";
import type { RunUpdateCiInput, UpdateCiReport } from "./run-update-ci.type.js";

const row = (id: string, status: CheckRow["status"], detail: string): CheckRow => ({
	id,
	title: id,
	status,
	detail,
	problems: [],
});

/** What the provider's masked answer says about the switch. */
function describeSwitch(variable: CiVariable | undefined): string {
	if (variable === undefined) {
		return `off: ${BACKUP_VARIABLE} is not set, so CircleCI is not running`;
	}
	const shown = variable.maskedValue.replace(/^x{4}/, "");
	return "on".endsWith(shown)
		? `on: ${BACKUP_VARIABLE} is set (shown as ${variable.maskedValue}); the backup run starts only when its value is exactly on`
		: `off: ${BACKUP_VARIABLE} is set to something other than on (shown as ${variable.maskedValue})`;
}

/** Runs `holocron update ci`; see the file's comment. */
export async function runUpdateCi(input: RunUpdateCiInput): Promise<UpdateCiReport> {
	/* v8 ignore next -- the console is only used outside tests, which inject `print` */
	const print = input.print ?? ((line: string) => console.log(line));
	const logger = input.logger ?? getLogger();
	const dryRun = Boolean(input.context.dryRun);
	const { provider, backup } = input;
	const rows: CheckRow[] = [];
	const finish = (): UpdateCiReport => {
		printCheckRows(rows, print);
		const summary = summariseChecks(rows);
		printCheckSummary(summary, print);
		const status = summary.fail > 0 ? "fail" : "ok";
		logger.info({ ...summary, status, provider }, "update ci");
		return { status, rows };
	};
	const fail = (id: string, detail: string): UpdateCiReport => {
		rows.push(row(id, "fail", detail));
		return finish();
	};
	print(style.header(`Holocron update ci${dryRun && !input.status ? " (dry-run)" : ""}`));
	print("");

	if ((backup === undefined) === !input.status) {
		return fail("flags", "pass one of --backup on, --backup off or --status");
	}
	// Turning it off and reading it are always allowed; turning it on does nothing unless the config has a backup run.
	if (backup === "on" && input.loaded.resolved.ci?.circleci?.mode !== "side-by-side") {
		return fail(
			"config",
			'`ci.circleci.mode` is not "side-by-side" in holocron.config.ts, so there is no backup run to turn on (set it, then `holocron sync`)'
		);
	}

	/* v8 ignore start -- the real loader is only built outside tests, which always inject one */
	const loader = input.loader ?? new PluginLoader(input.loaded.resolved, input.context);
	/* v8 ignore stop */
	let ci: Ci;
	try {
		await loader.load();
		ci = (await loader.loadNamedCapability(provider, {}, "ci")) as Ci;
	} catch (err) {
		return fail("provider", `the ${provider} plugin could not be loaded for \`ci\`: ${describeError(err)}`);
	}
	if (!ci.getVariable || !ci.setVariable || !ci.deleteVariable || !ci.describeVariableChange) {
		return fail("provider", `the ${provider} provider cannot read and change a project's variables`);
	}

	const value = backup === "on" ? "on" : undefined;
	try {
		if (input.status) {
			rows.push(row("backup", "ok", describeSwitch(await ci.getVariable(BACKUP_VARIABLE))));
			return finish();
		}
		const change = value === undefined ? `delete ${BACKUP_VARIABLE}` : `set ${BACKUP_VARIABLE} to ${value}`;
		if (dryRun) {
			printCiRequest(ci.describeVariableChange(BACKUP_VARIABLE, value), print);
			rows.push(row("backup", "skip", `dry run: would ${change} on ${provider}; nothing was sent`));
			return finish();
		}

		/* v8 ignore next -- the terminal is only asked outside tests, which inject `interactive` */
		const interactive = input.interactive ?? Boolean(process.stdin.isTTY);
		if (!input.yes && !interactive) {
			throw new NonInteractiveError(
				`\`update ci\` changes a ${provider} project variable; pass --yes to change it without asking, --dry-run to preview the request, or --status to only read`
			);
		}
		/* v8 ignore next -- inquirer only runs outside tests, which inject `confirm` */
		const ask = input.confirm ?? ((message: string) => confirm({ message, default: false }));
		if (!input.yes && !(await ask(`Turn the ${provider} backup run ${backup} (${change})?`))) {
			rows.push(row("backup", "skip", "not confirmed; nothing was changed"));
			return finish();
		}

		if (value !== undefined) {
			await ci.setVariable(BACKUP_VARIABLE, value);
			rows.push(row("backup", "ok", `on: ${BACKUP_VARIABLE} is set, so the next pipeline runs as backup`));
		} else if ((await ci.getVariable(BACKUP_VARIABLE)) === undefined) {
			rows.push(row("backup", "ok", `already off: ${BACKUP_VARIABLE} is not set`));
		} else {
			await ci.deleteVariable(BACKUP_VARIABLE);
			rows.push(row("backup", "ok", `off: ${BACKUP_VARIABLE} is deleted, so the next pipeline is not running`));
		}
	} catch (err) {
		if (err instanceof NonInteractiveError) throw err;
		rows.push(row("backup", "fail", describeError(err)));
	}
	return finish();
}
