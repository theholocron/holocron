import type { Logger } from "@theholocron/observability/core";

// ── Public API ────────────────────────────────────────────────────────

export type VaultProvider = "doppler" | "1password" | "infisical" | "none";

export type DeploymentProvider = "vercel" | "none";

export type AgentChoice = "claude" | "none";

export type RuntimeEnvironment = "node" | "browser" | "universal" | "none";

export interface RunNewInput {
	type: string;
	name: string;
	description?: string;
	homepage?: string;
	vaultProvider?: VaultProvider;
	vaultProject?: string;
	vaultConfig?: string;
	deploymentProvider?: DeploymentProvider;
	agent?: AgentChoice;
	runtimeEnvironment?: RuntimeEnvironment;
	protection?: string;
	openSource?: boolean;
	usesExternalPackages?: boolean;
	topics?: string[];
	skills?: string[];
	/** Mark the new repo as a GitHub template repository. */
	isTemplate?: boolean;
	/** GitHub org that owns both the template and the new repo. Default: "theholocron". */
	org?: string;
	/** npm scope of the new repo's packages, with or without the `@`. Default: the org. */
	scope?: string;
	/**
	 * GitHub admin token handed to `holocron sync` and `holocron setup` during verify through the child's environment
	 * (`HOLOCRON_ADMIN_TOKEN`), never its command line. With none, it is looked up in the environment, a credentials
	 * provider and the keyring.
	 */
	token?: string;
	dryRun?: boolean;
	noVerify?: boolean;
	/** Parent directory where the repo will be cloned. Default: process.cwd(). */
	cwd?: string;
	print?: (line: string) => void;
	/** Structured-logging sink — sibling of `print`. Defaults to the command-bound root. */
	logger?: Logger;
	/**
	 * The command that starts this CLI, used to run `sync` with the same version that is scaffolding.
	 * Default: the Node binary and the entry file of this process (no PATH lookup).
	 */
	selfCommand?: readonly string[];
	/** Injectable `gh` runner for testing; the `gh` checks and the template check read through it. */
	gh?: GhRunner;
	/** Injectable subprocess runner for testing. */
	exec?: (cmd: string, args: string[], opts: NewExecOptions) => void;
	/** Injectable file writer for testing. */
	writeFile?: (filepath: string, content: string) => void;
	/** Injectable file reader for testing (returns utf-8 string). */
	readFile?: (filepath: string) => string;
	/** Injectable directory walker for testing (returns absolute paths). */
	walkFiles?: (dir: string) => string[];
}

/** What one `gh` call gave back: its exit status (null when it did not start), its standard output, a start error. */
export interface GhResult {
	status: number | null;
	stdout: string;
	error?: Error;
}

/** Runs `gh` with the given arguments and waits for it; never prints. */
export type GhRunner = (args: string[]) => GhResult;

export interface NewReport {
	status: "ok" | "fail" | "dry-run";
	repoDir?: string;
	filesPatched?: string[];
	message?: string;
}

// ── Config generation ─────────────────────────────────────────────────

export interface HolocronConfigOptions {
	name: string;
	type: string;
	org?: string;
	description?: string;
	homepage?: string;
	vaultProvider?: VaultProvider;
	vaultProject?: string;
	vaultConfig?: string;
	deploymentProvider?: DeploymentProvider;
	agent?: AgentChoice;
	runtimeEnvironment?: RuntimeEnvironment;
	protection?: string;
	openSource?: boolean;
	usesExternalPackages?: boolean;
	topics?: string[];
	skills?: string[];
} /** How `new repo` runs a subprocess. */
export interface NewExecOptions {
	/** The directory to run it in. */
	cwd: string;
	/** Its input and output are this terminal's. */
	stdio: "inherit";
	/** Variables to add to the environment. */
	env?: Record<string, string>;
	/** Remove the credential variables (GitHub, Holocron, 1Password) from the environment first. */
	cleanEnv?: boolean;
}
