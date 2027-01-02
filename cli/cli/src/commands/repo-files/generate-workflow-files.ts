import {
	createAstromech,
	hostedReusableWorkflows,
	KNOWN_WORKFLOWS,
	localize,
	resolveTaskName,
	TASKS,
	workflowFile,
	workflowKey,
} from "@theholocron/astromech";
import { findRootSync } from "@theholocron/fs-utils";

import { getLogger } from "../../observability/logger/index.js";
import { NOTIFICATIONS_WORKFLOW_PATH, renderNotificationsWorkflow } from "../notifications-workflow/index.js";
import { withAutoPreviewDeployPaths } from "../preview-deploy-paths/index.js";
import { thinCallerFile } from "../thin-caller-file/index.js";
import { resolvePkgRelPath } from "../workflow-source-marker/index.js";
import { HOSTED_CALLER_PREFIX, hostedReusableFile, hostsReusables } from "./hosted-reusables.js";
import type { GeneratedWorkflowFile, RepoFilesInput, SkippedRepoFile } from "./repo-files.type.js";

/**
 * The thin-caller workflow for each task in the manifest, in the manifest's order. A task with no template is a
 * skipped entry, and a task with `ci: false` has no file. Nothing here is remote: astromech renders every file from the
 * manifest (the linter set, deploy paths, deploy and preview), and a bad manifest throws.
 *
 * Every config's callers are named for their task id, in the workflow, the job and the file (`test-unit.yml`, the id
 * with its colon a hyphen), and call the reusables in `theholocron/holocron` at `ci-v1` (`CI_HOME`). The repo that serves
 * the reusables (it has the `@theholocron/ci` package) calls them by path, `./.github/workflows/<flat name>.yml`, so a
 * PR that edits one runs it; its callers get the `ci.` prefix (`ci.test-unit.yml`) so they do not clash with the
 * reusables beside them, and its root config also writes the reusables. The root config of any repo writes the `ci`
 * aggregate caller.
 */
export function generateWorkflowFiles(input: RepoFilesInput): (GeneratedWorkflowFile | SkippedRepoFile)[] {
	const config = input.loaded.resolved;
	if (!config.tasks || config.tasks.length === 0) return [];

	// Stamped into every workflow so a second subpackage that opts into the same task name is caught as a collision
	// (holocron#1026), derived from the config's own directory rather than `--cwd`.
	const gitRoot = findRootSync(input.repoRoot, ".git", { fallback: "start", realpath: true }) as string;
	const pkgRelPath = resolvePkgRelPath(gitRoot, input.loaded.filepath);
	// A previewDeploy with a non-root cwd and no `with.paths` gets one from its workspace dependencies (holocron#1023).
	const tasks = withAutoPreviewDeployPaths(config.tasks, gitRoot);
	const astromech = createAstromech({
		cwd: input.repoRoot,
		config: {
			tasks: tasks,
			extraRequiredChecks: config.extraRequiredChecks,
			...(config.ci === undefined ? {} : { ci: config.ci }),
		},
		orgContext: { org: config.org, domain: config.domain },
		// Native delivery takes its app/team/group from the same declaration the release command reads.
		nativeApps: config.apps,
		...(input.statusContexts ? { statusContexts: input.statusContexts } : {}),
		logger: input.logger ?? getLogger(),
	});
	const files = astromech.thinCallers();

	// A package's own config (apps/sentinel) generates callers with the reusables' names too, so all of them move.
	const hosting = hostsReusables(gitRoot);

	const entries: (GeneratedWorkflowFile | SkippedRepoFile)[] = [];
	// One caller per entry. A task with no workflow of its own (`format`, a step of `lint:code`) writes none.
	const wanted = tasks.flatMap((entry) => {
		const name = typeof entry === "string" ? entry : entry.name;
		const id = resolveTaskName(name);
		if (id !== undefined && TASKS[id]?.workflow === false) return [];
		const callerId = typeof entry === "string" ? undefined : entry.id;
		return [{ name, key: workflowKey(name), file: callerId ?? workflowKey(name) }];
	});
	for (const { name, key, file } of wanted) {
		// deploy-docs / deploy-components have no static template: their content is always generated.
		const isCombinedContentOnly = key === "deploy-docs" || key === "deploy-components";
		if (!KNOWN_WORKFLOWS.has(key) && !isCombinedContentOnly) {
			entries.push({
				kind: "skip",
				step: `write workflow ${name}`,
				syncStep: `sync workflow ${name}`,
				message: `unknown workflow "${name}" — no template available`,
			});
			continue;
		}

		// Keyed by task id alone, whichever package's config generated it.
		const content = files.get(`${file}.yml`);
		if (content === undefined) continue; // ci: false, or no workflow of its own — nothing to write
		const filename = hosting ? `${HOSTED_CALLER_PREFIX}${workflowFile(file)}` : workflowFile(file);

		const preview = content.includes("workflows/preview.yml@") ? " (with preview)" : "";
		entries.push({
			kind: "file",
			path: `.github/workflows/${filename}`,
			content: thinCallerFile(pkgRelPath, hosting ? localize(content) : content),
			step: `write workflow ${name}${preview}`,
			syncStep: `sync workflow ${name}${preview}`,
			workflow: { task: file, filename },
		});
	}

	// Written once, by the root config, like the aggregate below: the workflow that tells Discord about a failed run and
	// a deploy (#1579). It watches the workflows of the manifest's tasks, or the `notifications.workflows` the config
	// names instead (a repo that wants fewer runs, or a package's own tasks, which this config cannot see).
	// `notifications.workflow: false` writes none.
	if (pkgRelPath === "." && config.notifications?.workflow !== false) {
		const watched = config.notifications?.workflows ?? wanted.map(({ file }) => file);
		const content = renderNotificationsWorkflow({ workflows: watched });
		if (content !== undefined) {
			entries.push({
				kind: "file",
				path: NOTIFICATIONS_WORKFLOW_PATH,
				content: thinCallerFile(pkgRelPath, content),
				step: "write workflow notifications",
				syncStep: "sync workflow notifications",
				workflow: { task: "notifications", filename: "platform.notifications.yml" },
			});
		}
	}

	// Written once, by the root config; a package's config would stamp them with its own `# Source package:`.
	if (hosting && pkgRelPath === ".") {
		// The `ci` aggregate (#1613): one caller that waits on everything the manifest marks required. Only here, in the
		// repo that serves `ci.yml`: polling for every check costs GitHub quota, so another repo lists its checks one by
		// one in its ruleset (spec `ci-flat-task-vocabulary`; holocron itself sets `ci.aggregate: none`, #2636).
		const aggregate = astromech.aggregateCaller();
		if (aggregate !== null) {
			const filename = `${HOSTED_CALLER_PREFIX}ci.yml`;
			entries.push({
				kind: "file",
				path: `.github/workflows/${filename}`,
				content: thinCallerFile(pkgRelPath, localize(aggregate)),
				step: "write workflow ci",
				syncStep: "sync workflow ci",
				workflow: { task: "ci", filename },
			});
		}
	}
	if (hosting && pkgRelPath === ".") {
		for (const [id, content] of hostedReusableWorkflows()) {
			// Sentinel posts the `ci` aggregate for this manifest, or there is none, so the reusable that polls for it is not generated either.
			if (id === "ci" && astromech.aggregatePoster() !== "actions") continue;
			const filename = workflowFile(id);
			entries.push({
				kind: "file",
				path: `.github/workflows/${filename}`,
				content: hostedReusableFile(id, content),
				step: `write reusable workflow ${id}`,
				syncStep: `sync reusable workflow ${id}`,
				workflow: { task: id, filename },
			});
		}
	}
	return entries;
}
