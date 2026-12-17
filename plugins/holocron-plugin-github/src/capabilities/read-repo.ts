import type { RepoSettings, SourceRepoInfo, SourceRulesetDetail, SourceSecurity } from "@theholocron/cli";
import type { GitHubClient, GitHubRepo, GitHubRulesetDetail } from "@theholocron/github-client";
import { ProviderApiError } from "@theholocron/http-client";

/** The settings `setup` writes, which `GET /repos/{repo}` reports under the same names. */
const SETTING_KEYS = [
	"allow_squash_merge",
	"allow_merge_commit",
	"allow_rebase_merge",
	"squash_merge_commit_title",
	"squash_merge_commit_message",
	"allow_auto_merge",
	"allow_update_branch",
	"delete_branch_on_merge",
	"has_issues",
	"has_discussions",
	"has_projects",
	"has_wiki",
] as const satisfies ReadonlyArray<keyof RepoSettings & keyof GitHubRepo>;

/** The repository's description, homepage, default branch, topics and settings, from one read. */
export async function readRepoInfo(client: GitHubClient, repo: string): Promise<SourceRepoInfo> {
	const data = await client.repos.getRepo(repo);
	const settings: RepoSettings = { default_branch: data.default_branch };
	for (const key of SETTING_KEYS) {
		const value = data[key];
		if (value !== undefined) (settings as Record<string, boolean | string>)[key] = value;
	}
	return {
		description: data.description ?? null,
		homepage: data.homepage ?? null,
		defaultBranch: data.default_branch,
		topics: data.topics ?? [],
		settings,
	};
}

/** A ruleset reduced to what `setup` writes: its enforcement, rule types, required status checks and the app a check is pinned to. */
export function toRulesetDetail(data: GitHubRulesetDetail): SourceRulesetDetail {
	const rules = data.rules ?? [];
	const checks = rules.find((r) => r.type === "required_status_checks")?.parameters?.required_status_checks;
	const entries = Array.isArray(checks) ? (checks as Array<{ context?: unknown; integration_id?: unknown }>) : [];
	const sources: Record<string, number> = {};
	for (const entry of entries) {
		if (typeof entry.integration_id === "number") sources[String(entry.context)] = entry.integration_id;
	}
	const pr = rules.find((r) => r.type === "pull_request")?.parameters;
	const strict = rules.find((r) => r.type === "required_status_checks")?.parameters
		?.strict_required_status_checks_policy;
	const restriction = pr?.dismissal_restriction as
		{ enabled?: unknown; allowed_actors?: Array<{ actor_id?: number; actor_type?: string }> } | undefined;
	const pullRequest: NonNullable<SourceRulesetDetail["pullRequest"]> = {};
	if (typeof pr?.require_extra_approval_for_unattributed_changes === "boolean") {
		pullRequest.requireExtraApprovalForUnattributedChanges = pr.require_extra_approval_for_unattributed_changes;
	}
	if (typeof pr?.dismiss_stale_reviews_on_push === "boolean") {
		pullRequest.dismissStaleReviewsOnPush = pr.dismiss_stale_reviews_on_push;
	}
	if (Array.isArray(pr?.allowed_merge_methods)) {
		pullRequest.allowedMergeMethods = (pr.allowed_merge_methods as unknown[]).map(String);
	}
	if (restriction && typeof restriction === "object") {
		pullRequest.dismissalRestriction = {
			enabled: restriction.enabled === true,
			allowedActors: (restriction.allowed_actors ?? []).map((a) => ({
				...(typeof a.actor_id === "number" ? { actorId: a.actor_id } : {}),
				actorType: String(a.actor_type),
			})),
		};
	}
	return {
		name: data.name,
		enforcement: data.enforcement as SourceRulesetDetail["enforcement"],
		ruleTypes: rules.map((r) => r.type),
		requiredChecks: entries.map((c) => String(c.context)),
		...(data.conditions?.ref_name?.include ? { includes: data.conditions.ref_name.include } : {}),
		...(Object.keys(sources).length > 0 ? { requiredCheckSources: sources } : {}),
		...(Object.keys(pullRequest).length > 0 ? { pullRequest } : {}),
		...(typeof strict === "boolean" ? { strictRequiredStatusChecks: strict } : {}),
		...(data.bypass_actors
			? {
					bypassActors: data.bypass_actors.map((a) => ({
						...(typeof a.actor_id === "number" ? { actorId: a.actor_id } : {}),
						actorType: a.actor_type,
						bypassMode: a.bypass_mode,
					})),
				}
			: {}),
	};
}

/** The value, or `undefined` when GitHub refuses the read (permission, plan, feature absent). Other errors still throw. */
async function readable<T>(read: () => Promise<T>): Promise<T | undefined> {
	try {
		return await read();
	} catch (err) {
		if (err instanceof ProviderApiError) return undefined;
		throw err;
	}
}

/** Which security features are on. One GitHub refuses to report is left out, not reported as off. */
export async function readSecurity(client: GitHubClient, repo: string): Promise<SourceSecurity> {
	const [data, alerts, fixes, reporting, codeScanning] = await Promise.all([
		readable(() => client.repos.getRepo(repo)),
		readable(() => client.security.vulnerabilityAlertsEnabled(repo)),
		readable(() => client.security.automatedSecurityFixesEnabled(repo)),
		readable(() => client.security.privateVulnerabilityReportingEnabled(repo)),
		readable(() => client.security.codeScanningDefaultSetupState(repo)),
	]);
	const analysis = data?.security_and_analysis;
	const on = (feature: string): boolean | undefined => {
		const status = analysis?.[feature]?.status;
		return status === undefined ? undefined : status === "enabled";
	};
	const found: SourceSecurity = {
		vulnerabilityAlerts: alerts,
		automatedSecurityFixes: fixes,
		secretScanning: on("secret_scanning"),
		secretScanningPushProtection: on("secret_scanning_push_protection"),
		privateVulnerabilityReporting: reporting,
		codeScanningDefaultSetup: codeScanning === undefined ? undefined : codeScanning === "configured",
	};
	return Object.fromEntries(Object.entries(found).filter(([, v]) => v !== undefined));
}
