import { type CheckRow, printCheckRows, printCheckSummary, summariseChecks } from "@theholocron/kyber/ui";
import { errorMessage } from "@theholocron/misc-utils";

import { agentChildEnv } from "../agent-child-env/agent-child-env.js";
import { agentTokenPath, readAgentToken } from "../agent-token-file/agent-token-file.js";
import type { RunStartAgentInput, StartAgentResult } from "./run-start-agent.type.js";

const row = (
	id: string,
	title: string,
	status: CheckRow["status"],
	detail: string,
	problems: string[] = []
): CheckRow => ({
	id,
	title,
	status,
	detail,
	problems,
});

/**
 * `holocron start agent -- <command>` (spec `tech-agent-secrets`): starts an agent's process with the credentials of the
 * `agent` Environment and nothing else.
 *
 * It refuses a missing, linked, shared or empty token file; reads the Environment in memory with the Service Account's
 * token; builds the child's environment apart from the token's (every `OP_*` name left out, `HOLOCRON_ENVIRONMENT=agent`
 * set, the Environment's variables added, a name that could change what runs refused); and runs the program in the
 * foreground. The token is read for that one call and is never in the child. Rows name paths, counts and variable
 * names, never a value, and the token is taken out of an error's text before it is shown.
 *
 * @param input - The command, the ports and whether to start anything.
 */
export async function runStartAgent(input: RunStartAgentInput): Promise<StartAgentResult> {
	const print = input.print ?? ((line: string) => console.log(line));
	const { ports } = input;
	const rows: CheckRow[] = [];
	const end = (status: "ok" | "fail", exitCode: number): StartAgentResult => {
		printCheckRows(rows, print);
		printCheckSummary(summariseChecks(rows), print);
		return { status, exitCode, rows };
	};
	const fail = (r: CheckRow): StartAgentResult => {
		rows.push(r);
		return end("fail", 1);
	};

	const [program, ...args] = input.command;
	if (program === undefined) {
		return fail(
			row("command", "the program", "fail", "name the program to run after `--`: holocron start agent -- claude")
		);
	}

	const path = agentTokenPath(ports.env, ports.home);
	const file = readAgentToken(path, ports.fs);
	if (file.status === "fail")
		return fail(row("token-file", "the Service Account's token file", "fail", `${path}: ${file.reason}`));
	rows.push(
		row("token-file", "the Service Account's token file", "ok", `${path} (mode 600, in a private directory)`)
	);

	let environment: string;
	try {
		environment = await ports.environmentName();
	} catch (err) {
		return fail(row("environment", "the agent Environment", "fail", `cannot name it: ${errorMessage(err)}`));
	}
	let entries;
	try {
		entries = await ports.readEntries(environment, file.token);
	} catch (err) {
		const text = errorMessage(err).split(file.token).join("[redacted]");
		return fail(row("environment", "the agent Environment", "fail", `could not read "${environment}": ${text}`));
	}
	const child = agentChildEnv(ports.env, entries);
	if (child.given.length === 0) {
		return fail(
			row(
				"environment",
				"the agent Environment",
				"fail",
				`"${environment}" holds no variable the agent can be given: make its tokens and import them (docs: tokens, the agent layer)`
			)
		);
	}
	rows.push(
		row(
			"environment",
			"the agent Environment",
			"ok",
			`"${environment}": ${child.given.length} variable(s) for the agent: ${child.given.join(", ")}`
		)
	);
	if (child.skipped.length > 0) {
		rows.push(
			row(
				"skipped",
				"names not given to the agent",
				"skip",
				`${child.skipped.length} name(s) left out`,
				child.skipped.map((s) => `${s.name}: ${s.reason}`)
			)
		);
	}

	if (input.dryRun) {
		rows.push(
			row(
				"start",
				"the agent",
				"skip",
				`dry run: would start \`${program}\` with those variables and no Service Account token`
			)
		);
		return end("ok", 0);
	}
	rows.push(
		row("start", "the agent", "ok", `starting \`${program}\` with those variables and no Service Account token`)
	);
	printCheckRows(rows, print);
	printCheckSummary(summariseChecks(rows), print);
	try {
		const exitCode = await ports.spawn(program, args, child.env);
		return { status: "ok", exitCode, rows };
	} catch (err) {
		print(`could not start \`${program}\`: ${errorMessage(err)}`);
		return { status: "fail", exitCode: 1, rows };
	}
}
