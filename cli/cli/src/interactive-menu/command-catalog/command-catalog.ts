import { createCommandRegistry } from "@theholocron/kyber/menu";

import { applyIssueTypesEntry } from "../../commands/apply-issue-types/apply-issue-types.entry.js";
import { authCheckEntry } from "../../commands/auth/auth-check.entry.js";
import { authListEntry } from "../../commands/auth/auth-list.entry.js";
import { authSetEntry } from "../../commands/auth/auth-set.entry.js";
import { authUnsetEntry } from "../../commands/auth/auth-unset.entry.js";
import { authExportEntry } from "../../commands/auth-export/auth-export.entry.js";
import { checkReleaseEntry } from "../../commands/check-release/check-release.entry.js";
import { cleanupEmbedsEntry } from "../../commands/cleanup-embeds/cleanup-embeds.entry.js";
import { cleanupPreviewEntry } from "../../commands/cleanup-preview/cleanup-preview.entry.js";
import { cloneEntry } from "../../commands/clone/clone.entry.js";
import { closeIncidentEntry } from "../../commands/close-incident/close-incident.entry.js";
import { closeWorkEntry } from "../../commands/close-work/close-work.entry.js";
import { completionEntry } from "../../commands/completion/completion.entry.js";
import { configShowEntry } from "../../commands/config-show/config-show.entry.js";
import { councilSetupEntry } from "../../commands/council-setup/council-setup.entry.js";
import { cutoverCiEntry } from "../../commands/cutover-ci/cutover-ci.entry.js";
import { deployEntry } from "../../commands/deploy/deploy.entry.js";
import { deployOnReleaseEntry } from "../../commands/deploy/deploy-on-release.entry.js";
import { doctorEntry } from "../../commands/doctor/doctor.entry.js";
import { doctorAllEntry } from "../../commands/doctor/doctor-all.entry.js";
import { doctorAgentEntry } from "../../commands/doctor-agent/doctor-agent.entry.js";
import { doctorCiEntry } from "../../commands/doctor-ci/doctor-ci.entry.js";
import { doctorDnsEntry } from "../../commands/doctor-dns/doctor-dns.entry.js";
import { doctorEnvironmentsEntry } from "../../commands/doctor-environments/doctor-environments.entry.js";
import { doctorErrorsEntry } from "../../commands/doctor-errors/doctor-errors.entry.js";
import { doctorFlagsEntry } from "../../commands/doctor-flags/doctor-flags.entry.js";
import { doctorGitHubAppEntry } from "../../commands/doctor-github-app/doctor-github-app.entry.js";
import { doctorLogsEntry } from "../../commands/doctor-logs/doctor-logs.entry.js";
import { doctorMonitoringEntry } from "../../commands/doctor-monitoring/doctor-monitoring.entry.js";
import { doctorNativeEntry } from "../../commands/doctor-native/doctor-native.entry.js";
import { doctorNotificationsEntry } from "../../commands/doctor-notifications/doctor-notifications.entry.js";
import { doctorProjectEntry } from "../../commands/doctor-project/doctor-project.entry.js";
import { doctorReleasesEntry } from "../../commands/doctor-releases/doctor-releases.entry.js";
import { doctorRepoEntry } from "../../commands/doctor-repo/doctor-repo.entry.js";
import { doctorSecretsEntry } from "../../commands/doctor-secrets/doctor-secrets.entry.js";
import { doctorTokensEntry } from "../../commands/doctor-tokens/doctor-tokens.entry.js";
import { doctorWikiEntry } from "../../commands/doctor-wiki/doctor-wiki.entry.js";
import { doctorWorkersEntry } from "../../commands/doctor-workers/doctor-workers.entry.js";
import { githubAppCreateEntry } from "../../commands/github-app-create/github-app-create.entry.js";
import { ideasPromoteEntry } from "../../commands/ideas-promote/ideas-promote.entry.js";
import { ideasSyncEntry } from "../../commands/ideas-sync/ideas-sync.entry.js";
import { installEntry } from "../../commands/install/install.entry.js";
import { issueCreateEntry } from "../../commands/issue-create/issue-create.entry.js";
import { issueUpdateEntry } from "../../commands/issue-update/issue-update.entry.js";
import { listFlagsEntry } from "../../commands/list-flags/list-flags.entry.js";
import { migrateIssueEntry } from "../../commands/migrate/migrate-issue/migrate-issue.entry.js";
import { migrateIssuesEntry } from "../../commands/migrate/migrate-issues/migrate-issues.entry.js";
import { migrateProjectEntry } from "../../commands/migrate/migrate-project/migrate-project.entry.js";
import { monitoringCheckEntry } from "../../commands/monitoring-check/monitoring-check.entry.js";
import { moveTagEntry } from "../../commands/move-tag/move-tag.entry.js";
import { newRepoEntry } from "../../commands/new/new-repo.entry.js";
import { newDomainEntry } from "../../commands/new-domain/new-domain.entry.js";
import { newIncidentEntry } from "../../commands/new-incident/new-incident.entry.js";
import { newInstanceEntry } from "../../commands/new-instance/new-instance.entry.js";
import { newWorkEntry } from "../../commands/new-work/new-work.entry.js";
import { notificationsChannelAddEntry } from "../../commands/notifications-channel-add/notifications-channel-add.entry.js";
import { notificationsCreateServerEntry } from "../../commands/notifications-create-server/notifications-create-server.entry.js";
import { notificationsDedupeEntry } from "../../commands/notifications-dedupe/notifications-dedupe.entry.js";
import { notificationsLinkEntry } from "../../commands/notifications-link/notifications-link.entry.js";
import { notificationsSetupEntry } from "../../commands/notifications-setup/notifications-setup.entry.js";
import { notificationsSyncRolesEntry } from "../../commands/notifications-sync-roles/notifications-sync-roles.entry.js";
import { npmBumpVersionsEntry } from "../../commands/npm-bump-versions/npm-bump-versions.entry.js";
import { openEntry } from "../../commands/open/open.entry.js";
import { openRequestsEntry } from "../../commands/open-requests/open-requests.entry.js";
import { pluginCreateEntry } from "../../commands/plugin-create/plugin-create.entry.js";
import { probeEntry } from "../../commands/probe/probe.entry.js";
import { projectMoveEntry } from "../../commands/project/move/move.entry.js";
import { projectCloseEntry } from "../../commands/project/project-close/project-close.entry.js";
import { projectCreateEntry } from "../../commands/project/project-create/project-create.entry.js";
import { projectListEntry } from "../../commands/project/project-list/project-list.entry.js";
import { projectSetupEntry } from "../../commands/project/project-setup/project-setup.entry.js";
import { projectStatusEntry } from "../../commands/project/project-status/project-status.entry.js";
import { projectReconcileEntry } from "../../commands/project/reconcile/reconcile.entry.js";
import { providerEntry } from "../../commands/provider/provider.entry.js";
import { publishEntry } from "../../commands/publish/publish.entry.js";
import { publishApproveEntry } from "../../commands/publish/publish-approve.entry.js";
import { reconcileCiEntry } from "../../commands/reconcile-ci/reconcile-ci.entry.js";
import { redeliverWebhooksEntry } from "../../commands/redeliver-webhooks/redeliver-webhooks.entry.js";
import { repoCleanupBranchesEntry } from "../../commands/repo-cleanup-branches/repo-cleanup-branches.entry.js";
import { repoPropertiesApplyEntry } from "../../commands/repo-properties/repo-properties-apply.entry.js";
import { requestsExportEntry } from "../../commands/requests-export/requests-export.entry.js";
import { rotateTokensEntry } from "../../commands/rotate-tokens/rotate-tokens.entry.js";
import { runCiEntry } from "../../commands/run/run-ci.entry.js";
import { screenshotEntry } from "../../commands/screenshot/screenshot.entry.js";
import { secretSetEntry } from "../../commands/secret-set/secret-set.entry.js";
import { secretsListEntry } from "../../commands/secrets-list/secrets-list.entry.js";
import { secretsSyncEntry } from "../../commands/secrets-sync/secrets-sync.entry.js";
import { setupEntry } from "../../commands/setup/setup.entry.js";
import { showFlagEntry } from "../../commands/show-flag/show-flag.entry.js";
import { skillsInstallEntry } from "../../commands/skills/skills-install.entry.js";
import { skillsListEntry } from "../../commands/skills/skills-list.entry.js";
import { skillsRemoveEntry } from "../../commands/skills/skills-remove.entry.js";
import { skillsUpdateEntry } from "../../commands/skills/skills-update.entry.js";
import { specsSyncEntry } from "../../commands/specs-sync/specs-sync.entry.js";
import { startAgentEntry } from "../../commands/start-agent/start-agent.entry.js";
import { startWorkEntry } from "../../commands/start-work/start-work.entry.js";
import { syncEntry } from "../../commands/sync/sync.entry.js";
import { syncFlagsEntry } from "../../commands/sync-flags/sync-flags.entry.js";
import { syncGithubEntry } from "../../commands/sync-github/sync-github.entry.js";
import { syncIncidentsEntry } from "../../commands/sync-incidents/sync-incidents.entry.js";
import { syncIssuesEntry } from "../../commands/sync-issues/sync-issues.entry.js";
import { syncPrsEntry } from "../../commands/sync-prs/sync-prs.entry.js";
import { syncReadmeEntry } from "../../commands/sync-readme/sync-readme.entry.js";
import { syncReleasesEntry } from "../../commands/sync-releases/sync-releases.entry.js";
import { syncRequestsEntry } from "../../commands/sync-requests/sync-requests.entry.js";
import { syncTemplatesEntry } from "../../commands/sync-templates/sync-templates.entry.js";
import { syncToolingEntry } from "../../commands/sync-tooling/sync-tooling.entry.js";
import { tunnelUpEntry } from "../../commands/tunnel-up/tunnel-up.entry.js";
import { updateCiEntry } from "../../commands/update-ci/update-ci.entry.js";
import { updateFlagEntry } from "../../commands/update-flag/update-flag.entry.js";
import { updateGitHubAppEntry } from "../../commands/update-github-app/update-github-app.entry.js";
import { updateIncidentEntry } from "../../commands/update-incident/update-incident.entry.js";
import { updateWorkEntry } from "../../commands/update-work/update-work.entry.js";
import { upgradeDepsEntry } from "../../commands/upgrade-deps/upgrade-deps.entry.js";
import { upgradeNodeEntry } from "../../commands/upgrade-node/upgrade-node.entry.js";
import { uploadCoverageEntry } from "../../commands/upload-coverage/upload-coverage.entry.js";

/**
 * The full command surface for the interactive menu. Each entry lives next to the command it describes
 * (`commands/<name>/<name>.entry.ts`) and is listed here in menu order; this module does not introspect yargs at runtime.
 * `run <task>` has no entry of its own: the bare-`holocron` menu merges in {@link buildRunMenuEntries}'s dynamically-built
 * ones instead, since the task namespace is this repo's own resolved manifest, not a static set this module can
 * enumerate. `job` and `passthrough` stay un-prompted either way; picking a task and running it plain covers the
 * common case, and typing `holocron run <task> <job> -- <args>` directly is one step away for everything else.
 * `run lint commit-msg <file>` stays excluded entirely: it's invoked exclusively from `.husky/commit-msg "$1"`, never
 * typed by a human.
 */
const registry = createCommandRegistry(
	[
		cloneEntry,
		completionEntry,
		doctorEntry,
		doctorAllEntry,
		probeEntry,
		providerEntry,
		setupEntry,
		secretSetEntry,
		secretsListEntry,
		secretsSyncEntry,
		notificationsChannelAddEntry,
		doctorMonitoringEntry,
		doctorNotificationsEntry,
		doctorAgentEntry,
		doctorEnvironmentsEntry,
		doctorProjectEntry,
		doctorGitHubAppEntry,
		doctorLogsEntry,
		doctorWikiEntry,
		doctorNativeEntry,
		doctorFlagsEntry,
		listFlagsEntry,
		showFlagEntry,
		syncFlagsEntry,
		updateFlagEntry,
		installEntry,
		openEntry,
		doctorErrorsEntry,
		doctorWorkersEntry,
		projectMoveEntry,
		repoPropertiesApplyEntry,
		applyIssueTypesEntry,
		migrateIssueEntry,
		migrateIssuesEntry,
		migrateProjectEntry,
		doctorDnsEntry,
		doctorRepoEntry,
		doctorSecretsEntry,
		doctorTokensEntry,
		doctorCiEntry,
		doctorReleasesEntry,
		notificationsSetupEntry,
		councilSetupEntry,
		notificationsCreateServerEntry,
		notificationsLinkEntry,
		notificationsSyncRolesEntry,
		notificationsDedupeEntry,
		cleanupEmbedsEntry,
		specsSyncEntry,
		deployEntry,
		screenshotEntry,
		cleanupPreviewEntry,
		deployOnReleaseEntry,
		monitoringCheckEntry,
		npmBumpVersionsEntry,
		moveTagEntry,
		publishEntry,
		publishApproveEntry,
		syncEntry,
		repoCleanupBranchesEntry,
		runCiEntry,
		syncGithubEntry,
		syncIssuesEntry,
		syncIncidentsEntry,
		syncPrsEntry,
		syncReleasesEntry,
		syncTemplatesEntry,
		ideasSyncEntry,
		syncToolingEntry,
		syncRequestsEntry,
		ideasPromoteEntry,
		issueCreateEntry,
		newWorkEntry,
		issueUpdateEntry,
		startWorkEntry,
		startAgentEntry,
		updateWorkEntry,
		closeWorkEntry,
		checkReleaseEntry,
		newIncidentEntry,
		updateIncidentEntry,
		closeIncidentEntry,
		syncReadmeEntry,
		configShowEntry,
		newRepoEntry,
		pluginCreateEntry,
		skillsInstallEntry,
		skillsRemoveEntry,
		skillsListEntry,
		skillsUpdateEntry,
		upgradeNodeEntry,
		upgradeDepsEntry,
		authSetEntry,
		authUnsetEntry,
		authCheckEntry,
		authListEntry,
		authExportEntry,
		requestsExportEntry,
		openRequestsEntry,
		uploadCoverageEntry,
		githubAppCreateEntry,
		tunnelUpEntry,
		newDomainEntry,
		newInstanceEntry,
		// project: one entry per subcommand of `holocron project`; add new ones here.
		projectListEntry,
		projectCreateEntry,
		projectCloseEntry,
		projectSetupEntry,
		projectStatusEntry,
		// project (SPEC-0020)
		projectReconcileEntry,
		cutoverCiEntry,
		updateCiEntry,
		updateGitHubAppEntry,
		reconcileCiEntry,
		redeliverWebhooksEntry,
		rotateTokensEntry,
	],
	"interactive-menu"
);

/** Every Holocron command, in menu order: what {@link launchMenu} lists and what a leaf handler's prompt reads. */
export const COMMAND_REGISTRY = registry.entries;

/** Look up a command's menu entry by its full name — for Layer 3 call sites in `cli.ts`. */
export const getEntry = registry.getEntry;
