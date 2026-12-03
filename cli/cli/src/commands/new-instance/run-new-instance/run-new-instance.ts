import { type CheckRow, printCheckRows, printCheckSummary, summariseChecks } from "@theholocron/kyber/ui";
import { errorMessage } from "@theholocron/misc-utils";

import { instanceInputs } from "../../instance-inputs/instance-inputs.js";
import type { InstanceInput } from "../../instance-inputs/instance-inputs.type.js";
import { instanceTokenGuide } from "../../instance-token-guide/instance-token-guide.js";
import type { TokenGuide } from "../../instance-token-guide/instance-token-guide.type.js";
import { resolveCopies } from "../resolve-copies/resolve-copies.js";
import { stepRow } from "../step-row/step-row.js";
import { tokenProblem } from "../token-problem/token-problem.js";
import type {
	EnvironmentRead,
	InstanceEntry,
	InstanceOutcome,
	InstanceSetup,
	NewInstanceResult,
	RunNewInstanceInput,
} from "./run-new-instance.type.js";

/** The steps in order, which is also how a stop says what is left: the step that stopped it and every one after. */
const STEPS = [
	"the plan",
	"the Environment",
	"project and domain",
	"the GitHub App",
	"the import",
	"the tokens",
	"sync",
	"deploy",
	"the read-backs",
	"the App's installation",
] as const;
type Step = (typeof STEPS)[number];

type ReadEnvironment = Extract<EnvironmentRead, { status: "ok" }>;

/**
 * `holocron new instance`: makes a whole instance of an app, in the order that worked for the preview Sentinel (spec
 * `tech-new-instance-command`, step 7 of its rollout is the command around this): plan, the Environment, project and
 * domain, the GitHub App, one import file, the tokens only a person makes, sync, deploy, the read-backs and the App's
 * installation. It stops at the first step that does not work and says what is left; a rerun skips what is done (a name the
 * Environment already holds is never written again, so a generated secret is not rotated); `dryRun` runs the reads and writes
 * nothing; it asks once before the first write unless `yes`.
 *
 * Every effect is behind `deps`, so this function is only the order, the stops and the rows. No value is ever printed,
 * logged or returned: the entries it hands to `deps` are the only place one exists, and they are dropped when it returns.
 */
export async function runNewInstance(input: RunNewInstanceInput): Promise<NewInstanceResult> {
	const { app, target, deps } = input;
	const yes = input.yes ?? false;
	const dryRun = input.dryRun ?? false;
	const print = input.print ?? ((line: string) => console.log(line));
	const rows: CheckRow[] = [];
	let tokens: TokenGuide[] = [];
	let installUrl: string | undefined;

	const add = (
		id: string,
		title: string,
		status: CheckRow["status"],
		detail: string,
		problems: string[] = []
	): void => {
		rows.push({ id: `instance:${id}`, title, status, detail, problems });
	};
	const end = (status: NewInstanceResult["status"], stoppedAt?: Step): NewInstanceResult => {
		printCheckRows(rows, print);
		printCheckSummary(summariseChecks(rows), print);
		const left = stoppedAt ? STEPS.slice(STEPS.indexOf(stoppedAt)) : [];
		if (left.length > 0) print(`still to do: ${left.join(", ")}`);
		return { status, rows, tokens, left: [...left], ...(installUrl ? { installUrl } : {}) };
	};
	/** Runs one of the effects that only says whether it worked. A dry run only says it would. */
	const effect = async (
		id: string,
		title: string,
		run: (setup: InstanceSetup) => Promise<InstanceOutcome>,
		setup: InstanceSetup
	): Promise<boolean> => {
		if (dryRun) {
			add(id, title, "skip", "would run");
			return true;
		}
		const outcome = await run(setup);
		add(id, title, outcome.status, outcome.message ?? (outcome.status === "ok" ? "done" : "did not work"));
		return outcome.status === "ok";
	};

	// 1. The plan: the config says where every name of the instance comes from.
	let setup: InstanceSetup;
	let inputs: InstanceInput[];
	try {
		setup = await deps.load(app, target);
		inputs = instanceInputs({
			app,
			declaration: setup.declaration,
			filter: setup.filter,
			appNames: setup.appNames,
		});
	} catch (err) {
		add("plan", "the plan", "fail", errorMessage(err));
		return end("fail", "the plan");
	}

	// 2. The instance's own Environment: the CLI cannot make one, so it has to be there to be read and imported into.
	const own = await deps.readEnvironment(setup.environment);
	if (own.status !== "ok") {
		add(
			"environment",
			"the Environment",
			"fail",
			own.status === "missing"
				? `${setup.environment} does not exist: make it in the 1Password app (Developer, View Environments), then run this again`
				: `${setup.environment} could not be read: ${own.reason}`
		);
		return end("fail", "the Environment");
	}
	const holds = (read: ReadEnvironment, name: string): boolean => {
		const entry = read.entries[name];
		return entry !== undefined && !entry.blank;
	};
	const has = (name: string): boolean => holds(own, name);

	const copyNames = inputs.filter((input) => input.source === "copy" && !has(input.name)).map((input) => input.name);
	const copyRead = copyNames.length > 0 ? await deps.readEnvironment(setup.copyEnvironment, copyNames) : undefined;
	const resolved = resolveCopies(inputs, copyRead, has, setup.copyEnvironment);
	for (const { name, why } of resolved.demoted)
		add(`copy:${name}`, `${name} is not copied`, "skip", `${why}; it is yours to set`);

	const missing = (source: InstanceInput["source"]) =>
		resolved.inputs.filter((input) => input.source === source && !has(input.name));
	const toGenerate = missing("generate");
	const toSet = missing("value");
	const toCopy = missing("copy");
	const persons = missing("person").map((input) => input.name);
	const slots = persons.filter((name) => own.entries[name] === undefined);
	const appMissing = setup.appNames.length > 0 && setup.appNames.some((name) => !has(name));
	add(
		"plan",
		"the plan",
		"ok",
		`${resolved.inputs.length} names in ${setup.environment} (${resolved.inputs.filter((input) => has(input.name)).length} already there): ` +
			`${toGenerate.length} to make up, ${toSet.length} constants, ${toCopy.length} to copy from ${setup.copyEnvironment}, ` +
			`${appMissing ? setup.appNames.length : 0} from the GitHub App, ${persons.length} tokens that are a person's`
	);

	// What goes in the one import file: the values the CLI has, the App's credentials and an empty slot for each token.
	const importNames = [
		...[...toGenerate, ...toSet, ...toCopy].map((input) => input.name),
		...(appMissing ? setup.appNames : []),
		...slots,
	];

	// 3. One question before the first write.
	if (!dryRun && !yes) {
		const lines = [
			`make the project ${setup.project}${setup.domain ? ` and its domain ${setup.domain}` : ""}`,
			`hand ${importNames.length} names to ${setup.environment} for import: ${importNames.join(", ") || "(none)"}`,
			appMissing
				? "make the GitHub App from its manifest (you press Create GitHub App once)"
				: "keep the GitHub App as it is",
		];
		if (!(await deps.confirm(lines))) {
			add("confirm", "the question", "skip", "not confirmed: nothing was written");
			return end("cancelled", "project and domain");
		}
	}

	// 4. The project and its domain.
	const projectSteps = await deps.ensureProject(setup, dryRun);
	rows.push(...projectSteps.map(stepRow));
	if (projectSteps.some((step) => step.status === "fail")) return end("fail", "project and domain");

	// 5. The GitHub App: its credentials join the one import file instead of a file of their own.
	const collected: InstanceEntry[] = [];
	if (setup.appNames.length === 0) {
		add("app", "the GitHub App", "skip", "no GitHub App is declared for this instance");
	} else if (!appMissing) {
		add("app", "the GitHub App", "ok", "the Environment already holds its credentials");
	} else if (dryRun) {
		add("app", "the GitHub App", "skip", `would make the App; its credentials: ${setup.appNames.join(", ")}`);
	} else {
		const made = await deps.createApp(setup, (entries) => {
			collected.push(...entries);
		});
		if (made.status === "fail") {
			add("app", "the GitHub App", "fail", made.message ?? "the App was not made");
			return end("fail", "the GitHub App");
		}
		installUrl = made.installUrl;
		add("app", "the GitHub App", "ok", `made; its credentials: ${collected.map((entry) => entry.name).join(", ")}`);
	}

	// 6. The one import file: the values the CLI has, and an empty slot for each token a person makes.
	let current: ReadEnvironment = own;
	if (dryRun) {
		add(
			"import",
			"the import file",
			importNames.length === 0 ? "ok" : "skip",
			importNames.length === 0
				? "the Environment already holds every name"
				: `would hand off ${importNames.length} names: ${importNames.join(", ")}`
		);
	} else {
		const entries: InstanceEntry[] = [
			...toGenerate.map((input) => ({ name: input.name, value: deps.generate(input.name) })),
			...toSet.map((input) => ({ name: input.name, value: input.value as string })),
			...toCopy.map((input) => ({ name: input.name, value: resolved.values.get(input.name) as string })),
			...collected,
			...slots.map((name) => ({ name, value: "" })),
		];
		if (entries.length === 0) {
			add("import", "the import file", "ok", "the Environment already holds every name");
		} else {
			const handed = await deps.handOff(entries, setup.environment);
			if (handed.status === "fail") {
				add("import", "the import file", "fail", handed.message ?? "the import file was not handed off");
				return end("fail", "the import");
			}
			const after = await deps.readEnvironment(setup.environment);
			if (after.status !== "ok") {
				add(
					"import",
					"the import file",
					"fail",
					`${setup.environment} could not be read after the import${after.status === "unreadable" ? `: ${after.reason}` : ""}`
				);
				return end("fail", "the import");
			}
			const lost = entries
				.filter((entry) => entry.value !== "" && !holds(after, entry.name))
				.map((entry) => entry.name);
			if (lost.length > 0) {
				add(
					"import",
					"the import file",
					"fail",
					`the import did not land: ${lost.join(", ")} still missing from ${setup.environment}`
				);
				return end("fail", "the import");
			}
			add("import", "the import file", "ok", `${entries.length} names handed off and imported`);
			current = after;
		}
	}

	// 7. The tokens only a person can make: named, with where and what each needs. The run stops here until they are in.
	const blank = persons.filter((name) => !holds(current, name));
	if (blank.length === 0) {
		add("tokens", "the tokens", "ok", "no token is missing");
	} else {
		tokens = instanceTokenGuide(blank, setup.tokens, setup.layer);
		const problems = tokens.map(tokenProblem);
		if (dryRun) {
			add("tokens", "the tokens", "skip", `${blank.length} for a person to make: ${blank.join(", ")}`, problems);
		} else {
			add(
				"tokens",
				"the tokens",
				"fail",
				`${blank.length} still to make and fill in ${setup.environment}: ${blank.join(", ")}`,
				problems
			);
			return end("waiting", "the tokens");
		}
	}

	// 8. Sync, deploy and the read-backs.
	if (!(await effect("sync", "sync the Environment to the project", deps.sync, setup))) return end("fail", "sync");
	if (!(await effect("deploy", "deploy the instance", deps.deploy, setup))) return end("fail", "deploy");
	if (dryRun) {
		add("read-back", "the read-backs", "skip", "would read the webhook, doctor github-app and doctor secrets");
	} else {
		const found = await deps.readBack(setup);
		rows.push(...found);
		if (found.some((row) => row.status === "fail")) return end("fail", "the read-backs");
	}

	// 9. The one step with no API: installing the App on the repositories it should see.
	if (setup.appNames.length === 0) return end("ok");
	installUrl = installUrl ?? setup.installUrl;
	add(
		"install",
		"install the GitHub App",
		installUrl ? "ok" : "skip",
		installUrl
			? `install it on the repositories it should see: ${installUrl}`
			: "install it from its settings page; its link was printed when it was made"
	);
	return end("ok", "the App's installation");
}
