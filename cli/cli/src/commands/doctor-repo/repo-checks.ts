import { isTask, type StatusContext } from "@theholocron/astromech";
import { declaredVsActual } from "@theholocron/kyber/ui";

import { AREA_PREFIX, areaLabelDefs } from "../../area-labels/index.js";
import type { ResolvedHolocronConfig } from "../../config/index.js";
import { ProviderApiError, type SourceSecurity, type TeamEntry } from "../../plugin/index.js";
import { previewLabelDefs } from "../../preview-labels/index.js";
import { aggregatePin } from "../aggregate-pin/index.js";
import { propertySyncSkip } from "../property-sync-skip/index.js";
import { CAPABILITIES_PROPERTY, capabilityValues } from "../repo-properties/capability-property/index.js";
import { requiredChecksFor } from "../required-checks-for/index.js";
import { branchRulesetName, RULESET_NAME } from "../setup/branch-protection.js";
import { deriveCapabilities } from "../setup/derived-properties/index.js";
import { CANONICAL_LABELS, STALE_LABELS } from "../setup/labels.js";
import { repoSettingsFor } from "../setup/repo-settings-for/index.js";
import type { RepoCheck } from "./doctor-repo.type.js";
import { comparePinnedSources } from "./pinned-sources.js";
import { compareRequiredContexts } from "./required-contexts.js";
import { compareRulesetSettings } from "./ruleset-settings.js";
import { viewChecks } from "./view-checks.js";

const quote = (value: unknown): string => JSON.stringify(value);
const onOff = (value: boolean): string => (value ? "on" : "off");

/**
 * The groups of repository settings `setup` writes through the `source` capability, each only when the config
 * declares it (labels and security toggles are always written, so they are always checked). Variables, secrets and
 * environments are separate checks. Pages, `CODEOWNERS` and the generated files are not compared here.
 */
export function repoChecks(
	config: ResolvedHolocronConfig,
	repoRoot: string,
	statusContexts?: readonly StatusContext[]
): RepoCheck[] {
	const repo = config.repo;
	const preset = repo?.protection && repo.protection !== "none" ? repo.protection : undefined;
	const checks: RepoCheck[] = [];

	if (config.description || config.homepage) {
		checks.push({
			id: "repo-description",
			title: "description and homepage match",
			needs: "getRepoInfo",
			async run(source) {
				const info = await source.getRepoInfo!();
				const declared = new Map<string, string>();
				if (config.description) declared.set("description", config.description);
				if (config.homepage) declared.set("homepage", config.homepage);
				const actual = new Map([
					["description", info.description ?? ""],
					["homepage", info.homepage ?? ""],
				]);
				const problems = declaredVsActual(declared, actual, {
					noun: "repository field",
					flagExtra: false,
					show: quote,
				});
				return { problems, checked: declared.size };
			},
		});
	}

	if (repo?.defaultBranch || preset) {
		checks.push({
			id: "repo-settings",
			title: "default branch and settings match",
			needs: "getRepoInfo",
			async run(source) {
				const info = await source.getRepoInfo!();
				// `setup` applies the balanced settings only when a protection preset is set.
				const declared = new Map(
					Object.entries(preset ? repoSettingsFor(repo?.ruleset) : {}) as Array<[string, boolean | string]>
				);
				if (repo?.defaultBranch) declared.set("default_branch", repo.defaultBranch);
				const actual = new Map(Object.entries(info.settings) as Array<[string, boolean | string]>);
				const problems = declaredVsActual(declared, actual, {
					noun: "repository setting",
					flagExtra: false,
					show: quote,
				});
				return { problems, checked: declared.size };
			},
		});
	}

	if (repo?.topics && repo.topics.length > 0) {
		const topics = repo.topics;
		checks.push({
			id: "repo-topics",
			title: "topics match",
			needs: "getRepoInfo",
			async run(source) {
				const info = await source.getRepoInfo!();
				// `setup` replaces the whole set, so a topic it does not name is one it would remove.
				const problems = declaredVsActual(
					new Map(topics.map((t) => [t, true])),
					new Map(info.topics.map((t) => [t, true])),
					{ noun: "topic" }
				);
				return { problems, checked: topics.length };
			},
		});
	}

	const properties = declaredProperties(config);
	if (properties.size > 0 || repo?.properties?.sync === false) {
		checks.push({
			id: "repo-properties",
			title: "custom properties match",
			needs: "getProperties",
			async run(source) {
				const off = await propertySyncSkip(config, source);
				if (off !== undefined) return { skip: off };
				const found = await source.getProperties!();
				const actual = new Map(
					Object.entries(found).map(([name, v]) => [name, Array.isArray(v) ? v.join(",") : v])
				);
				const problems = declaredVsActual(properties, actual, {
					noun: "property",
					flagExtra: false,
					show: quote,
				});
				return { problems, checked: properties.size };
			},
		});
	}

	// What `setup` would send, checked against the organization's definitions before GitHub refuses it: the
	// capabilities this config wires (a new capability is a value the organization's property may not allow yet) and the
	// values the config declares.
	const sent: Record<string, string | string[]> = {
		...Object.fromEntries(properties),
		holocron_capabilities: deriveCapabilities(config.providers),
	};
	checks.push({
		id: "repo-property-values",
		title: "custom property values are allowed by the organization",
		needs: "checkPropertyValues",
		async run(source) {
			const off = await propertySyncSkip(config, source);
			if (off !== undefined) return { skip: off };
			const problems = await source.checkPropertyValues!(sent);
			if (problems === undefined) {
				return {
					skip: "the organization's custom property definitions cannot be read with this token (it needs the organization's Custom properties: read)",
				};
			}
			return {
				problems: problems.map((p) => `${p}; add it in the organization's Settings, Custom properties`),
				checked: Object.keys(sent).length,
			};
		},
	});

	// The organization's property has to allow every capability the CLI defines, not only the ones this repo wires:
	// a capability added to the CLI is a value somebody must add to the organization's property, and the first sign
	// is otherwise a failed `setup` in whichever repo uses it first.
	checks.push({
		id: "repo-capabilities-allowed",
		title: `${CAPABILITIES_PROPERTY} allows every capability`,
		needs: "getOrgPropertyValues",
		async run(source) {
			const off = await propertySyncSkip(config, source);
			if (off !== undefined) return { skip: off };
			const allowed = await source.getOrgPropertyValues!(CAPABILITIES_PROPERTY);
			if (allowed === undefined) {
				return {
					skip: `the organization's ${CAPABILITIES_PROPERTY} definition cannot be read with this token, is not defined or takes any value`,
				};
			}
			const have = new Set(allowed);
			const wanted = capabilityValues();
			return {
				problems: wanted
					.filter((v) => !have.has(v))
					.map(
						(v) =>
							`"${v}" is not an allowed value of ${CAPABILITIES_PROPERTY}; run \`holocron apply properties\``
					),
				checked: wanted.length,
			};
		},
	});

	checks.push({
		id: "repo-labels",
		title: "labels match",
		needs: "listLabels",
		async run(source) {
			const found = await source.listLabels!();
			const actual = new Map(found.map((l) => [l.name.toLowerCase(), l]));
			const problems = declaredVsActual(new Map(CANONICAL_LABELS.map((l) => [l.name, l])), actual, {
				noun: "label",
				flagExtra: false,
				equal: (a, b) => a.color === b.color && a.description === b.description,
				show: (l) => `${l.color} ${quote(l.description)}`,
			});
			// Labels outside the canonical set are left alone, except the stale ones `setup` deletes.
			for (const name of STALE_LABELS)
				if (actual.has(name)) problems.push(`stale label ${name} (setup removes it)`);
			return { problems, checked: CANONICAL_LABELS.length };
		},
	});

	// The `area:<name>` labels the config declares (spec `tech-github-area-labels`). Only a declared area that is missing
	// fails; an `area:` label nobody declared is an `info` note, since a person may have made it for a reason. The
	// patterns were judged when the config loaded, so they are not compared again.
	const areaLabels = areaLabelDefs(repo?.labels?.areas);
	if (areaLabels.length > 0) {
		checks.push({
			id: "repo-area-labels",
			title: "area labels exist",
			needs: "listLabels",
			async run(source) {
				const found = await source.listLabels!();
				const have = new Set(found.map((l) => l.name.toLowerCase()));
				const declared = new Set(areaLabels.map((l) => l.name.toLowerCase()));
				const problems = areaLabels
					.filter((l) => !have.has(l.name.toLowerCase()))
					.map((l) => `missing label ${l.name} (setup makes it)`);
				const info = found
					.filter((l) => l.name.toLowerCase().startsWith(AREA_PREFIX) && !declared.has(l.name.toLowerCase()))
					.map((l) => `${l.name} is not declared in \`repo.labels.areas\``);
				return { problems, checked: areaLabels.length, info };
			},
		});
	}

	// The labels the `deploy-preview` tasks name (#3423). A missing one fails (the preview cannot be asked for; `setup`
	// makes it); a description that differs from the standard one is an `info` note, since `setup` only makes missing
	// labels and never patches one a person edited.
	const previewLabels = previewLabelDefs(config.tasks);
	if (previewLabels.length > 0) {
		checks.push({
			id: "repo-preview-labels",
			title: "preview labels exist",
			needs: "listLabels",
			async run(source) {
				const found = await source.listLabels!();
				const actual = new Map(found.map((l) => [l.name.toLowerCase(), l]));
				const problems = previewLabels
					.filter((l) => !actual.has(l.name.toLowerCase()))
					.map((l) => `missing label ${l.name} (setup makes it)`);
				const info = previewLabels
					.filter((l) => {
						const have = actual.get(l.name.toLowerCase());
						return have !== undefined && have.description !== l.description;
					})
					.map(
						(l) => `${l.name} has the description ${quote(actual.get(l.name.toLowerCase())!.description)}`
					);
				return { problems, checked: previewLabels.length, info };
			},
		});
	}

	// The saved views of the Issues page: an `info` row each, failing only for a filter the search refuses.
	checks.push(...viewChecks(repo?.views));

	if (repo?.teams && repo.teams.length > 0) {
		const teams = repo.teams;
		const manualTeams = config.doctor?.manualTeams ?? [];
		checks.push({
			id: "repo-teams",
			title: "team access matches",
			needs: "listTeamAccess",
			async run(source) {
				const found = await source.listTeamAccess!();
				const problems = declaredVsActual(
					new Map(teams.map(teamPermission)),
					new Map(found.map((t) => [t.slug, t.permission])),
					{ noun: "team", flagExtra: false, show: quote }
				);
				// A team with access that the config does not list is only said, never a failure.
				const known = new Set(
					[...teams.map((t) => teamPermission(t)[0]), ...manualTeams].map((s) => s.toLowerCase())
				);
				const undeclared = found.map((t) => t.slug).filter((slug) => !known.has(slug.toLowerCase()));
				const info =
					undeclared.length > 0
						? [`${undeclared.length} team(s) with access not in \`repo.teams\`: ${undeclared.join(", ")}`]
						: [];
				return { problems, checked: teams.length, info };
			},
		});
	}

	if (preset) {
		checks.push({
			id: "repo-protection",
			title: "branch protection matches",
			needs: "getRulesetDetail",
			async run(source) {
				let rulesets;
				try {
					rulesets = await source.listRulesets();
				} catch (err) {
					// Free plans have no rulesets API; `setup` then falls back to classic protection, which is not read here.
					if (err instanceof ProviderApiError && err.status === 403) {
						return {
							skip: "rulesets are not available on this plan (classic branch protection is not read)",
						};
					}
					throw err;
				}
				const found = rulesets.find((r) => r.name === RULESET_NAME);
				if (!found) return { problems: [`missing ruleset ${RULESET_NAME}`], checked: 1 };
				const detail = await source.getRulesetDetail!(found.id);
				const required = preset === "strict" ? requiredChecksFor(config, repoRoot, statusContexts) : [];
				const rules = [
					"deletion",
					"non_fast_forward",
					"pull_request",
					...(required.length > 0 ? ["required_status_checks"] : []),
				];
				const problems = [
					...declaredVsActual(
						new Map([["enforcement", "active"]]),
						new Map([["enforcement", detail.enforcement]]),
						{
							noun: "ruleset",
							show: quote,
						}
					),
					...declaredVsActual(
						new Map(rules.map((r) => [r, true])),
						new Map(detail.ruleTypes.map((r) => [r, true])),
						{
							noun: "ruleset rule",
						}
					),
					...compareRequiredContexts(required, detail.requiredChecks),
					...compareRulesetSettings(repo?.ruleset, detail),
				];
				return { problems, checked: 6 + rules.length + required.length };
			},
		});
	}

	// One row per branch of `repo.protectedBranches` (#2894): its ruleset exists and is what `setup` would write.
	if (preset) {
		for (const branch of repo?.protectedBranches ?? []) {
			const name = branchRulesetName(branch);
			checks.push({
				id: `repo-protected-branch-${branch}`,
				title: `branch ${branch} is protected`,
				needs: "getRulesetDetail",
				async run(source) {
					let rulesets;
					try {
						rulesets = await source.listRulesets();
					} catch (err) {
						if (err instanceof ProviderApiError && err.status === 403) {
							return {
								skip: "rulesets are not available on this plan (classic branch protection is not read)",
							};
						}
						throw err;
					}
					const found = rulesets.find((r) => r.name === name);
					if (!found) return { problems: [`missing ruleset ${name}`], checked: 1 };
					const detail = await source.getRulesetDetail!(found.id);
					const required = preset === "strict" ? requiredChecksFor(config, repoRoot, statusContexts) : [];
					const rules = [
						"deletion",
						"non_fast_forward",
						"pull_request",
						...(required.length > 0 ? ["required_status_checks"] : []),
					];
					const target = `refs/heads/${branch}`;
					const problems = [
						...declaredVsActual(
							new Map([["enforcement", "active"]]),
							new Map([["enforcement", detail.enforcement]]),
							{ noun: "ruleset", show: quote }
						),
						// A ruleset that is not reported with its refs is not compared on them.
						...(detail.includes !== undefined &&
						!(detail.includes.length === 1 && detail.includes[0] === target)
							? [
									`ruleset ${name} applies to ${detail.includes.join(", ") || "no branch"}, expected ${target}`,
								]
							: []),
						...declaredVsActual(
							new Map(rules.map((r) => [r, true])),
							new Map(detail.ruleTypes.map((r) => [r, true])),
							{ noun: "ruleset rule" }
						),
						...compareRequiredContexts(required, detail.requiredChecks),
						...comparePinnedSources(
							aggregatePin(config.ci, required).pins,
							detail.requiredCheckSources ?? {}
						),
						...compareRulesetSettings(repo?.ruleset, detail),
					];
					return { problems, checked: 7 + rules.length + required.length };
				},
			});
		}
	}

	if (preset === "strict") {
		checks.push({
			id: "repo-ci-pin",
			title: "ci / Required checks is pinned to the declared app",
			needs: "getRulesetDetail",
			async run(source) {
				const plan = aggregatePin(config.ci, requiredChecksFor(config, repoRoot, statusContexts));
				if (plan.problem) return { problems: [plan.problem], checked: 1 };
				let rulesets;
				try {
					rulesets = await source.listRulesets();
				} catch (err) {
					if (err instanceof ProviderApiError && err.status === 403)
						return { skip: "rulesets are not available on this plan" };
					throw err;
				}
				const found = rulesets.find((r) => r.name === RULESET_NAME);
				if (!found) return { skip: `no ruleset ${RULESET_NAME} (see repo-protection)` };
				const detail = await source.getRulesetDetail!(found.id);
				const actual = detail.requiredCheckSources ?? {};
				if (Object.keys(plan.pins).length === 0 && Object.keys(actual).length === 0) {
					return { skip: "not pinned: ci.pin is off, so any app may satisfy ci / Required checks" };
				}
				return {
					problems: comparePinnedSources(plan.pins, actual),
					checked: Math.max(Object.keys(plan.pins).length, 1),
				};
			},
		});
	}

	checks.push({
		id: "repo-security",
		title: "security settings match",
		needs: "getSecurity",
		async run(source) {
			const found = await source.getSecurity!();
			// `setup` turns every one on, and turns CodeQL default setup off when an advanced workflow replaces it.
			const advanced = (config.tasks ?? [])
				.map((e) => (typeof e === "string" ? e : e.name))
				.some((name) => isTask(name, "scan:code"));
			const wanted: Required<SourceSecurity> = {
				vulnerabilityAlerts: true,
				automatedSecurityFixes: true,
				secretScanning: true,
				secretScanningPushProtection: true,
				privateVulnerabilityReporting: true,
				codeScanningDefaultSetup: !advanced,
			};
			// A feature the provider did not report (plan, token) is not a difference.
			const declared = new Map(Object.entries(wanted).filter(([k]) => k in found));
			if (declared.size === 0) return { skip: "the provider reported none of the security settings" };
			const problems = declaredVsActual(declared, new Map(Object.entries(found) as [string, boolean][]), {
				noun: "security setting",
				flagExtra: false,
				show: onOff,
			});
			// The generic line for CodeQL says what differs; with `scan:code` it also says what it costs (holocron#3092).
			if (advanced && found.codeScanningDefaultSetup === true) {
				const generic = "security setting codeScanningDefaultSetup: declared off, found on";
				const specific =
					"CodeQL default setup is on next to the `scan:code` workflow, so GitHub refuses that workflow's results and the check fails (GitHub turns the default setup on when a repository becomes public; `setup` turns it off). A private repository without Advanced Security cannot run `scan:code` at all: drop the task there";
				return {
					problems: problems.map((line) => (line === generic ? specific : line)),
					checked: declared.size,
				};
			}
			return { problems, checked: declared.size };
		},
	});

	return checks;
}

function teamPermission(entry: TeamEntry): [string, string] {
	return typeof entry === "string" ? [entry, "push"] : [entry.slug, entry.permission];
}

/** The custom properties the config declares (and the protection level `setup` stamps), as text. */
function declaredProperties(config: ResolvedHolocronConfig): Map<string, string> {
	const repo = config.repo;
	const out = new Map<string, string>();
	if (repo?.protection && repo.protection !== "none") out.set("holocron_branch_protection_level", repo.protection);
	const manual = repo?.properties ?? {};
	if (manual.lifecycle) out.set("lifecycle", manual.lifecycle);
	if (manual.open_source !== undefined) out.set("open_source", String(manual.open_source));
	if (manual.runtime_environment) out.set("runtime_environment", manual.runtime_environment);
	if (manual.uses_external_packages !== undefined)
		out.set("uses_external_packages", String(manual.uses_external_packages));
	return out;
}
