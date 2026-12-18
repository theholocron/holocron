/**
 * `@theholocron/astromech` — the Holocron task runner.
 *
 * An astromech droid runs a starfighter's maintenance, diagnostics and
 * system wiring while the pilot flies. This does that for a repo: one
 * task manifest drives `holocron run` (local), `holocron run ci` (the CI
 * suite locally), the generated GitHub Actions workflows, the
 * `package.json` scripts, the linter set, and the required-checks list.
 *
 * A plain library — not a capability plugin. `@theholocron/cli` depends
 * on it and instantiates it once.
 *
 * ```ts
 * import { createAstromech } from "@theholocron/astromech";
 *
 * const astromech = createAstromech({ cwd });
 * const report = astromech.run("test", { passthrough: ["--watch"] });
 * ```
 *
 * The config surface (`defineConfig`, `TasksConfig`, `loadTasksConfig`)
 * lives in the zero-runtime-dep `@theholocron/astromech/config` subpath.
 */

export type {
	AggregateAnnotation,
	AggregateApi,
	AggregateCheckRun,
	AggregateCommitStatus,
	AggregateResult,
	AggregateRow,
	AggregateWrite,
	EvaluateAggregateInput,
	PostAggregateInput,
	PostAggregateResult,
	RequiredChecksFailure,
	RequiredChecksInput,
	RequiredChecksState,
	RequiredChecksVerdict,
} from "./aggregate/index.js";
export {
	AGGREGATE_CHECK_NAME,
	AGGREGATE_SHADOW_CHECK_NAME,
	AGGREGATE_TIMEOUT_MS,
	evaluateAggregate,
	postAggregate,
	requiredChecksVerdict,
} from "./aggregate/index.js";
export { createAstromech } from "./astromech.js";
export type { Astromech, AstromechOptions, RunOptions } from "./astromech.type.js";
export type { AggregateChecks } from "./generators/aggregate-checks/index.js";
export { aggregateChecks } from "./generators/aggregate-checks/index.js";
export { aggregatePoster } from "./generators/aggregate-poster/index.js";
export { DEFAULT_ORG, DOT_GITHUB_REPO, HOLOCRON_REPO, localize } from "./generators/ci-ref/index.js";
export type { CircleciConfigOptions, CircleciFiles } from "./generators/circleci-config/index.js";
export { circleciConfig } from "./generators/circleci-config/index.js";
export { BACKUP_VARIABLE, CIRCLECI_CONTINUATION_PATH } from "./generators/circleci-setup/index.js";
export type { CircleciTask } from "./generators/circleci-tasks/index.js";
export { circleciTasks } from "./generators/circleci-tasks/index.js";
export type { DocsCoverageMode, WorkspacePackage } from "./generators/codecov/index.js";
export {
	codecovFlagNames,
	codecovUploads,
	DOCUMENTATION_FLAG,
	packageLocation,
	readWorkspacePackages,
} from "./generators/codecov/index.js";
export {
	hostedReusableWorkflows,
	REUSABLE_ACTIONS,
	REUSABLE_WORKFLOWS,
	reusableTemplates,
	WORKFLOW_TEMPLATE_PROPERTIES,
} from "./generators/github-action-reusable-workflows/index.js";
export type { OrgContext, PreviewConfig } from "./generators/github-action-thin-callers/index.js";
export {
	deriveDeployPaths,
	extractPreviewConfig,
	generateCombinedDeployContent,
	generateThinCallerContent,
	KNOWN_WORKFLOWS,
	normalizeWorkflowWith,
	SENTINEL_CHECK_CONTEXTS,
	WORKFLOW_CHECK_CONTEXTS,
	WORKFLOW_TEMPLATES,
} from "./generators/github-action-thin-callers/index.js";
export { AGGREGATE_CHECK, DCO_CHECK, requiredChecks } from "./generators/required-checks/index.js";
export type {
	MergedScripts,
	PackageRole,
	PackageScriptProblem,
	PlannedKind,
	PlannedTask,
	RepoShape,
} from "./generators/scripts/index.js";
export {
	checkPackageScripts,
	isGeneratedScript,
	mergeScripts,
	planSuites,
	planTasks,
	scriptsFor,
} from "./generators/scripts/index.js";
export type { StatusContext } from "./generators/task-check-contexts/index.js";
export type { TsconfigOptions } from "./generators/tsconfig/index.js";
export { createTsconfig } from "./generators/tsconfig/index.js";
export type { LocalRunner, TaskDef } from "./registry/index.js";
export type { TaskGroup, TaskScope } from "./registry/index.js";
export { CI_ORDER, TASKS } from "./registry/index.js";
export { PRERELEASE_CHANNEL, RELEASE_BRANCHES } from "./release-branches/index.js";
export type {
	CheckReleaseLinesInput,
	GitTag,
	NpmDistTags,
	PackageBehind,
	ReleaseLine,
	ReleaseTagCheck,
	ReleaseTagState,
} from "./release-tags/index.js";
export { checkReleaseLines, compareVersions, wedgeFix } from "./release-tags/index.js";
export type { CiJobReport, CiOptions, CiReport } from "./tasks/ci/index.js";
export { runCi } from "./tasks/ci/index.js";
export { defaultPaths } from "./tasks/deploy-on-release/default-paths/index.js";
export type {
	DeployOnReleaseOptions,
	DeployOnReleaseReport,
	DeployOnReleaseResult,
} from "./tasks/deploy-on-release/index.js";
export { deployOnRelease, recordDeploys } from "./tasks/deploy-on-release/index.js";
export {
	describeTasks,
	isTask,
	KNOWN_TASKS,
	PNPM_BUILTIN_COMMANDS,
	RESERVED_SCRIPT_NAMES,
	resolveTaskName,
	scriptName,
	suiteMembers,
	SUITES,
	workflowKey,
} from "./vocabulary/index.js";
export { idFromSource, workflowFile } from "@theholocron/ci";
// Aliased: codecov's own, differently-shaped WorkspacePackage ({ slug, name,
// dir }) already owns the unqualified name above (line 26) — this one
// carries { name, dir, version, dependencies, devDependencies }, what
// defaultPaths() and workspaceDependencies() actually need.
// workspaceDependencies() traverses both dependency maps transitively;
// devDependencies counts only when a caller opts in via its
// includeDevDependencies option (holocron#1071) — defaultPaths() does,
// deployOnRelease's own direct publish-wait call doesn't.
export type { WorkspacePackage as DeployWorkspacePackage } from "./tasks/deploy-on-release/workspace-packages/index.js";
export { workspacePackages } from "./tasks/deploy-on-release/workspace-packages/index.js";
export type { GroupJobReport, GroupOptions, GroupReport } from "./tasks/group/index.js";
export { runGroup } from "./tasks/group/index.js";
export { type ExecFn, type RunLogger, runTask, type RunTaskInput, type RunTaskReport } from "./tasks/run/index.js";
export { createConfig as createCommitMsg } from "./templates/configs/commit-msg/index.js";
export type { DependabotConfigOptions, DependabotIgnore } from "./templates/configs/dependabot/index.js";
export { createConfig as createDependabot } from "./templates/configs/dependabot/index.js";
export { createConfig as createDevmoji } from "./templates/configs/devmoji/index.js";
export { createConfig as createEditorconfig } from "./templates/configs/editorconfig/index.js";
export { createConfig as createEditorconfigChecker } from "./templates/configs/editorconfig-checker/index.js";
export { createConfig as createLabeler } from "./templates/configs/labeler/index.js";
export { createConfig as createPreCommit } from "./templates/configs/pre-commit/index.js";
export { createConfig as createPrePush } from "./templates/configs/pre-push/index.js";
export { createConfig as createPrepareCommitMsg } from "./templates/configs/prepare-commit-msg/index.js";
export {
	createIgnoreConfig as createYamlignore,
	createConfig as createYamllint,
} from "./templates/configs/yamllint/index.js";
export type { CreateHeaderOptions, HeaderFunctions, WorkflowHeaderFormat } from "./utils/create-header/index.js";
export { createHeader } from "./utils/create-header/index.js";
export { defaultListDirs } from "./utils/default-list-dirs/index.js";
export { defaultReadJson } from "./utils/default-read-json/index.js";
export { formatJson } from "./utils/format-json/index.js";
