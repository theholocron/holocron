import { type CheckRow, printCheckRows, printCheckSummary, summariseChecks } from "@theholocron/kyber/ui";
import { errorMessage } from "@theholocron/misc-utils";

import { ENVIRONMENT_LAYERS } from "../../credentials-environments/index.js";
import { getLogger } from "../../observability/logger/index.js";
import { instanceTokenGuide } from "../instance-token-guide/instance-token-guide.js";
import { tokenProblem } from "../new-instance/token-problem/token-problem.js";
import { agentTokenPath, readAgentToken } from "../start-agent/agent-token-file/agent-token-file.js";
import { tokenExpectations } from "../token-expectations/index.js";
import { agentTokenAgeRow } from "./agent-token-age/index.js";
import type { DoctorAgentReport, RunDoctorAgentInput } from "./doctor-agent.type.js";
import { createDoctorAgentPorts } from "./doctor-agent-ports/doctor-agent-ports.js";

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
 * `holocron doctor agent` (spec `tech-agent-secrets`): is the agent setup safe and complete? Read-only; it makes and
 * changes nothing, and prints names, modes and counts, never a value.
 *
 * It checks, in order: the Service Account's token file (private, the user's, in a private directory; a file that is not
 * there is a skip, because a machine with no agent is not broken); that `op` is installed; that the token reads the `agent`
 * Environment; that it **cannot** read any other layer's Environment (the check that the account is as narrow as it is meant
 * to be: a read that works is a failure naming the Environment); and which agent tokens the plugins declare that the
 * Environment does not hold yet, with where each is made and what it needs, so the list of tokens to create is always
 * current. A step that depends on an earlier one that did not work is not run.
 *
 * @param input - The loaded config, the context and, in a test, the ports.
 */
export async function runDoctorAgent(input: RunDoctorAgentInput): Promise<DoctorAgentReport> {
	const print = input.print ?? ((line: string) => console.log(line));
	const logger = input.logger ?? getLogger();
	const ports = input.ports ?? createDoctorAgentPorts(input);
	const rows: CheckRow[] = [];
	const finish = (): DoctorAgentReport => {
		printCheckRows(rows, print);
		const summary = summariseChecks(rows);
		printCheckSummary(summary, print);
		const status = summary.fail > 0 ? "fail" : summary.ok === 0 ? "skip" : "ok";
		const first = rows.find((r) => r.status === "skip");
		logger.info({ ...summary, status }, "doctor agent");
		return { status, rows, summary, ...(status === "skip" && first ? { reason: first.detail } : {}) };
	};

	const path = agentTokenPath(ports.env, ports.home);
	const file = readAgentToken(path, ports.fs);
	if (file.status === "fail") {
		rows.push(
			row(
				"agent-token-file",
				"the Service Account's token file",
				file.missing ? "skip" : "fail",
				file.missing
					? `${path}: not there, so this machine has no agent set up (${file.reason})`
					: `${path}: ${file.reason}`
			)
		);
		return finish();
	}
	rows.push(
		row("agent-token-file", "the Service Account's token file", "ok", `${path} (mode 600, in a private directory)`)
	);

	rows.push(agentTokenAgeRow(file.modifiedAt, (input.now ?? (() => new Date()))()));

	if (!ports.opInstalled()) {
		rows.push(row("agent-op", "the 1Password CLI", "fail", "`op` is not installed: brew install 1password-cli"));
		return finish();
	}
	rows.push(row("agent-op", "the 1Password CLI", "ok", "`op` is installed"));

	const scrub = (err: unknown) => errorMessage(err).split(file.token).join("[redacted]");
	let environment: string;
	try {
		environment = await ports.environmentName();
	} catch (err) {
		rows.push(row("agent-environment", "the agent Environment", "fail", `cannot name it: ${scrub(err)}`));
		return finish();
	}
	let entries;
	try {
		entries = await ports.readEntries(environment, file.token);
	} catch (err) {
		rows.push(
			row("agent-environment", "the agent Environment", "fail", `could not read "${environment}": ${scrub(err)}`)
		);
		return finish();
	}
	rows.push(
		row(
			"agent-environment",
			"the agent Environment",
			"ok",
			`"${environment}" is readable: ${entries.length} variable(s)`
		)
	);

	// The boundary: the Service Account must reach this Environment and no other.
	const others = ENVIRONMENT_LAYERS.filter((layer) => layer !== "agent");
	const readable: string[] = [];
	for (const layer of others) {
		const name = environment.replace(/ - agent$/, ` - ${layer}`);
		try {
			await ports.readEntries(name, file.token);
			readable.push(name);
		} catch {
			// Refused, or not there: either way the agent cannot read it, which is the point.
		}
	}
	rows.push(
		readable.length > 0
			? row(
					"agent-narrow",
					"the Service Account reaches only the agent Environment",
					"fail",
					`it can read ${readable.length} other Environment(s): remove its access to them, or make a new Service Account`,
					readable.map((name) => `can read "${name}"`)
				)
			: row(
					"agent-narrow",
					"the Service Account reaches only the agent Environment",
					"ok",
					`it cannot read ${others.join(", ")} (refused or not there)`
				)
	);

	let tokens;
	try {
		tokens = await ports.declaredTokens();
	} catch (err) {
		rows.push(
			row(
				"agent-tokens",
				"the agent tokens",
				"skip",
				`could not read the plugins' declared tokens: ${scrub(err)}`
			)
		);
		return finish();
	}
	const expected = tokenExpectations(tokens, { layer: "agent" }).map((e) => e.envName);
	const held = new Set(entries.filter((e) => e.value !== "").map((e) => e.name));
	const missing = expected.filter((name) => !held.has(name));
	rows.push(
		missing.length > 0
			? row(
					"agent-tokens",
					"the agent tokens",
					"skip",
					`${missing.length} of ${expected.length} agent token(s) still to make`,
					instanceTokenGuide(missing, tokens, "agent").map(tokenProblem)
				)
			: row("agent-tokens", "the agent tokens", "ok", `all ${expected.length} declared agent token(s) are there`)
	);
	const others2 = entries.map((e) => e.name).filter((name) => !expected.includes(name));
	if (others2.length > 0) {
		rows.push(
			row(
				"agent-extras",
				"other variables the agent is given",
				"skip",
				`info: ${others2.length} variable(s) the plugins do not declare for the agent layer: ${others2.join(", ")}`
			)
		);
	}
	return finish();
}
