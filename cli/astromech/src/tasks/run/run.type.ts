/** Minimal structural logger — `@theholocron/observability`'s `Logger` satisfies it. */
export interface RunLogger {
	/** Records a debug-level structured line. */
	debug(obj: Record<string, unknown>, msg?: string): void;
	/** Records a warning. */
	warn(obj: Record<string, unknown>, msg?: string): void;
}

/**
 * Runs `cmd` and reports its exit code. `opts.env` is added to the child's
 * environment (on top of the parent's), e.g. `TURBO_SCM_BASE` for `--affected`.
 */
export type ExecFn = (
	cmd: string,
	args: string[],
	opts: { cwd: string; env?: Record<string, string> }
) => { exitCode: number };

/**
 * Everything `runTask` needs from the outside world. `createAstromech`
 * fills these with real implementations (or the caller's injected ones);
 * `runTask` never reaches for a global itself, so it has no default
 * branches to leave untested.
 */
export interface RunDeps {
	print: (line: string) => void;
	logger: RunLogger;
	exec: ExecFn;
	readFile: (path: string) => string;
	fileExists: (path: string) => boolean;
	listDir: (path: string) => string[];
	/** `node_modules/.bin/<bin>` or a PATH entry; `null` when not runnable. */
	lookPath: (cwd: string, bin: string) => string | null;
	/**
	 * What git ignores under `cwd` (a wholly ignored folder as `name/`), for a linter that must scan only what git would
	 * contain (#3292). Absent: nothing is left out.
	 */
	listIgnored?: (cwd: string) => string[];
}

/** What `runTask` needs for one task: the task, where to run it, and the injected dependencies. */
export interface RunTaskInput extends RunDeps {
	/** Registry task name, e.g. `"test"`. */
	task: string;
	/** Directory to run in. */
	cwd: string;
	/** Args after `--` on the command line, forwarded to the tool / turbo / script. */
	passthrough?: string[];
	/** Print the resolved command without running it. */
	dryRun?: boolean;
	/** The task's `with:` inputs from the manifest, for a task that plans its command from them (`lint:openapi`). */
	with?: Record<string, unknown>;
	/** Turn "no such task for this repo" (normally exit 0) into a failure. */
	required?: boolean;
	/** `turbo --filter=<pkg>` passthrough (monorepo). Ignored when the repo has no `turbo.json`. */
	filter?: string;
	/** `turbo --affected`: only the packages changed since `base`, plus their dependents. Ignored without a `turbo.json`. */
	affected?: boolean;
	/** Git ref `affected` compares against; falls back to `TURBO_SCM_BASE`. */
	base?: string;
	/**
	 * The environment: `affected` reads `GITHUB_EVENT_NAME`, `GITHUB_REF_NAME` and `TURBO_SCM_BASE`, and a `TURBO_HASH` says
	 * the task is already running inside turbo, so it is not handed to turbo again (#3075). Defaults to empty.
	 */
	env?: Record<string, string | undefined>;
}

/** The result of `runTask`. */
export interface RunTaskReport {
	/** `ok`, `fail`, `skip` (no such task for this repo), `dry-run` or `unknown` (not a registry task). */
	status: "ok" | "fail" | "skip" | "dry-run" | "unknown";
	/** Resolved command, for the caller / tests. */
	command?: string;
	/** Why the task failed or was skipped. */
	message?: string;
}
