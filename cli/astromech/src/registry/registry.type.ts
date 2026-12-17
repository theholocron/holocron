/** How to run one task locally. */
export interface LocalRunner {
	/** Binary to invoke — resolved from `node_modules/.bin` then PATH. */
	tool?: string;
	/** Args appended after the tool. */
	args?: string[];
	/** First entry whose `when` filename matches a repo-root file wins. */
	detect?: Array<{ when: RegExp; tool: string; args?: string[] }>;
	/** The task is already a holocron subcommand (`sync`, `sync-wiki`). */
	command?: string;
}

/**
 * What a task that runs from its `with:` inputs plans for this repo: not configured (a skip), unusable inputs (a
 * failure), or the tool to look for and the shell script that runs it.
 */
export type WithRunnerPlan =
	| { status: "unconfigured"; message: string }
	| { status: "invalid"; message: string }
	| { status: "ready"; tool: string; script: string };

/**
 * How a task fans out across every workspace via Turborepo — content-hash
 * caching + `^`-prefixed cross-package ordering, epic #672 D9 (#681).
 * Present only on tasks that genuinely run *per workspace* (a real build/
 * compile/test step); whole-repo single-run tools (prettier, betterleaks,
 * commitlint, yamllint, …) have no entry here — they stay off turbo.json
 * entirely and run once, un-fanned-out, the way they already do.
 */
export interface TurboTaskConfig {
	/** Glob patterns turbo hashes to decide whether a cached run is still valid. */
	inputs: string[];
	/** Glob patterns turbo caches/restores after a run. Empty array for a task with no build artifact (lint, typecheck). */
	outputs: string[];
	/** Task names this depends on — a bare name runs in this package first; `^name` waits on every upstream workspace's task. */
	dependsOn: string[];
}

/** The six intent groups. They survive only as documentation and `--help` grouping. */
export type TaskGroup = "Verification" | "Source Quality" | "Security" | "Delivery" | "Platform" | "Knowledge";

/** Where a task runs: once per package that has it, or once at the repo root. */
export type TaskScope = "package" | "repo";

/**
 * One registry task: its built-in runner (`local`) and its
 * Turborepo fan-out. `holocron run <task>` and `holocron run ci` start from this definition.
 */
export interface TaskDef {
	/** The intent group: documentation and `--help` grouping only. It is no longer part of any name. */
	group: TaskGroup;
	/**
	 * `package` — runs in each package that has the script (turbo-delegated); `repo` — runs once at the root (a linter
	 * group, a probe, a workflow). `holocron run <suite>` from a package directory runs only the package-scoped members.
	 */
	scope: TaskScope;
	/**
	 * The suite this task is a leaf of (`test` for `test:unit`). A suite is declared here, by its leaves; it is never a
	 * task id of its own, and `holocron run <suite>` runs the repo's configured members in registry order.
	 */
	suite?: string;
	/**
	 * Args that replace {@link LocalRunner.args} when `--check` is given, for a task that writes by default (`format`):
	 * `holocron run format --check` runs `prettier --check .` instead of `prettier --write .`.
	 */
	checkArgs?: string[];
	/** `false` — the task has no workflow of its own, so no thin caller is generated for it (`format`). */
	workflow?: false;
	/**
	 * The id of the workflow that runs this task's check, for a task with no workflow of its own: `format` is checked
	 * by an action that `lint:code` calls, so its host is `lint:code`.
	 */
	host?: string;
	/**
	 * `null` — the registry has no built-in runner (CodeQL, deploys, the
	 * bundle-size job). An explicit turbo task or `package.json` script still
	 * runs (resolution steps 1–2); with neither, `holocron run` does nothing
	 * and `holocron run ci` skips it — never a failure, even when the task is
	 * `required` (a CI-only check isn't a local one).
	 */
	local: LocalRunner | null;
	/**
	 * This task is a linter-group aggregate: `holocron run <task>` resolves
	 * this fixed set of `linters.ts` entries (still gated by each linter's
	 * own `detect`/`always` rule) and runs each natively, instead of using
	 * `local`. Replaces the old single `lint` task's auto-detected linter
	 * list (`config.tasks[].linters`) — a repo's choice of which of these
	 * run is now just whether it includes this task in `tasks: [...]`, same
	 * as any other task. See `linters.ts` / `run.ts`.
	 */
	linterGroup?: string[];
	/**
	 * For a task whose command depends on its `with:` inputs (`lint:openapi`: the spec, the ruleset, the prepare
	 * command): plans the local run from them. Runs after a turbo task or `package.json` script had their chance, and
	 * before `local`. `hasDefaultRuleset` is whether `.spectral.yaml` exists at the repo root.
	 */
	localFromWith?: (inputs: Record<string, unknown>, hasDefaultRuleset: boolean) => WithRunnerPlan;
	/** Carries a `preview` mode (Cloudflare/Vercel deploy, npm dist-tag, Fern preview docs, …). Cross-cutting, not its own task. */
	preview?: boolean;
	/** Turborepo fan-out config for this task — see {@link TurboTaskConfig}. Omitted for whole-repo, non-fan-out tasks. */
	turbo?: TurboTaskConfig;
}
