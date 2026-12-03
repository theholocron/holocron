import type { CheckRow } from "@theholocron/kyber/ui";

import type { PluginToken } from "../../auth/index.js";
import type { InstanceDeclaration } from "../../instance-declaration/index.js";
import type { TokenGuide } from "../../instance-token-guide/instance-token-guide.type.js";
import type { DeployFilter } from "../../secrets-sync/deploy-filter/index.js";
import type { SetupStepResult } from "../../setup/run-step/index.js";

/**
 * Everything the orchestrator needs to know about the instance, read from the config by `deps.load()` (spec
 * `tech-new-instance-command`, step 1). Names, addresses and declarations only: never a value.
 */
export interface InstanceSetup {
	/** The app's folder name (`sentinel`). */
	app: string;
	/** The target the app declares an instance for (`preview`). */
	target: string;
	/** The instance's layer (`preview`). */
	layer: string;
	/** The deployment project. */
	project: string;
	/** The domain the project serves, when the instance names one. */
	domain?: string;
	/** The instance's vault Environment (`<org/repo> - preview`), which the import fills and `sync` reads. */
	environment: string;
	/** The Environment `copy` names are read from (`<org/repo> - prod`). */
	copyEnvironment: string;
	/** `generate`, `values` and `copy` from the app's `deployment` options (`instanceDeclaration()`). */
	declaration: InstanceDeclaration;
	/** What the layer's `repo.secrets.deploy` entry lets the instance hold. */
	filter: DeployFilter;
	/** The names the GitHub App's credentials are written as; empty when the layer has no `githubApps` entry. */
	appNames: string[];
	/** The `githubApps` entry's name, for the read-back; present when `appNames` is not empty. */
	appInstance?: string;
	/** Every token the loaded plugins declare, for the guide to the ones a person makes. */
	tokens: PluginToken[];
	/** The link that installs the App, when it is known before the App is made. */
	installUrl?: string;
}

/** One name an Environment holds, never its value unless the caller asked for it and the entry is not concealed. */
export interface EnvironmentEntry {
	/** The entry exists with an empty value. */
	blank: boolean;
	/** The vault says the value is concealed: it is never read for a copy. */
	concealed: boolean;
	/** The value, only for a name `readEnvironment()` was asked for and only when the entry is not concealed. Never printed. */
	value?: string;
}

/** An Environment as read in memory. */
export type EnvironmentRead =
	| { status: "ok"; entries: Record<string, EnvironmentEntry> }
	/** The Environment does not exist: the CLI cannot make one, so a person does. */
	| { status: "missing" }
	| { status: "unreadable"; reason: string };

/** One line of the import file: a name and its value, or an empty value for a slot a person fills. Never printed or logged. */
export interface InstanceEntry {
	name: string;
	value: string;
}

/** How a seam that does one thing ended. `message` is for a row: never a value. */
export interface InstanceOutcome {
	status: "ok" | "fail";
	message?: string;
}

/** What making the GitHub App returned. */
export interface InstanceAppOutcome extends InstanceOutcome {
	/** The link that installs the App, once it exists. */
	installUrl?: string;
}

/**
 * Every effect of `holocron new instance` behind one interface, so the order of the steps, the stops and the resume are
 * tested with fakes. Part 5 wires the real ones: the config, the vault, `ensureInstanceProject()`, `runGithubAppCreate()`
 * with its `collect` option, `handOffSecrets()`, `runAppSync()`, `runAppDeploy()` and the three read-back rows.
 */
export interface NewInstanceDeps {
	/** Reads the config for the app and target; throws (a `ConfigError`) for a bad declaration or an unknown app. */
	load(app: string, target: string): Promise<InstanceSetup>;
	/** Reads an Environment's entries in memory. `valuesFor` names the entries whose value is wanted (the `copy` names). */
	readEnvironment(environment: string, valuesFor?: readonly string[]): Promise<EnvironmentRead>;
	/** Asks once before the first write; `lines` say what will be written, by name. */
	confirm(lines: string[]): Promise<boolean>;
	/** Makes the project and domain (`ensureInstanceProject()`); with `dryRun` the rows are `dry-run` and nothing is written. */
	ensureProject(setup: InstanceSetup, dryRun: boolean): Promise<SetupStepResult[]>;
	/** A fresh value for a name in `GENERATED_SECRETS` (`generateSecretValue()`). */
	generate(name: string): string;
	/** Makes the GitHub App from its manifest and hands its credentials to `collect` instead of a file of their own. */
	createApp(setup: InstanceSetup, collect: (entries: InstanceEntry[]) => void): Promise<InstanceAppOutcome>;
	/** Writes the one import file, waits for the person to import it and removes it. */
	handOff(entries: InstanceEntry[], environment: string): Promise<InstanceOutcome>;
	/** `sync <app> --env <target>`. */
	sync(setup: InstanceSetup): Promise<InstanceOutcome>;
	/** `deploy <app> --env <target>`. */
	deploy(setup: InstanceSetup): Promise<InstanceOutcome>;
	/** The three read-backs as rows: the webhook, `doctor github-app` and `doctor secrets`. */
	readBack(setup: InstanceSetup): Promise<CheckRow[]>;
}

export interface RunNewInstanceInput {
	/** The app's folder name. */
	app: string;
	/** The target the app declares an instance for (`preview`). */
	target: string;
	deps: NewInstanceDeps;
	/** Skip the one question before the first write. */
	yes?: boolean;
	/** Run the reads and write nothing. */
	dryRun?: boolean;
	/** Where the rows go. Defaults to the console. */
	print?: (line: string) => void;
}

/**
 * How a run ended. `waiting` is a stop for the person (tokens to create, then run again), `cancelled` is a "no" at the
 * question, `fail` is a step that did not work. Names, counts and addresses only.
 */
export interface NewInstanceResult {
	status: "ok" | "waiting" | "fail" | "cancelled";
	rows: CheckRow[];
	/** The tokens a person still has to make, with where and what each needs. Empty unless the run is `waiting`, or a dry run found some. */
	tokens: TokenGuide[];
	/** What is not done, in order, starting at the step that stopped the run. */
	left: string[];
	/** The link that installs the GitHub App, once it is known. */
	installUrl?: string;
}
