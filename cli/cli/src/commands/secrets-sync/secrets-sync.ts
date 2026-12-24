/**
 * `holocron sync secrets` — vault → destinations.
 *
 * Reads a named environment from the configured `vault` (1P
 * Environment / similar) as KEY=VALUE pairs, then fans those values
 * out to the configured destinations:
 *
 *  - `secrets` capability (e.g., GH Actions secrets) — repo-scope
 *  - `deployment` capability (e.g., Vercel env vars) — per-target
 *  - CircleCI project environment variables, for the keys of a `scope: "circleci"` entry of `repo.secrets.sync`
 *    (#3160), through the CircleCI plugin's `secrets` capability loaded by name; `--to circleci` writes only these
 *  - local `.env` file (optional, planned for v5.1 — currently skipped
 *    with a soft "not yet" note)
 *
 * Per-secret routing rules:
 *
 *  - `deployment` (for each target the caller asks for, defaults: production + preview) and a Worker's secrets fail
 *    closed (#2061): they receive only the keys `repo.secrets.deploy` names for this environment (an exact `keys`
 *    list and/or a `prefix`), passed in as `deployFilter`. With none, the run throws a `ConfigError` before it reads
 *    the vault. A name outside the filter is reported by name only and never reaches the provider.
 *  - `secrets` (GH Actions) fails closed too (#2104): with no `repo.secrets.sync` entry for the environment, no
 *    `--github-secret` (`--github-secret-scope` alone names no keys and is refused) and no deployment or Worker destination, the run throws a
 *    `ConfigError` before the vault is read, `--dry-run` included. A deployment or Worker sync alone writes nothing
 *    to `secrets`. Where a destination is named, `secrets` defaults to every key, repo-scoped — and a
 *    caller can pass `githubSecretKeys` (an allowlist, from repeatable
 *    `--github-secret KEY` CLI values) to restrict `secrets` to only
 *    those keys, and `githubSecretScope` (same `{ kind }` shape `secret
 *    set`'s own `--scope repo|env=NAME|org=NAME` parses to) to apply one
 *    scope to all of them. A key not in the allowlist is skipped for
 *    `secrets` entirely — still synced to `deployment` if configured.
 *    Needed for a vault holding a mix of deploy-only secrets and one
 *    CI-consumed, org-wide secret (holocron#781's Sentinel case: 4
 *    Vercel-only keys + one org-scoped Axiom ingest token that
 *    a workflow in `theholocron/.github` also read).
 *  - With no `--github-secret`, the routes come from `repo.secrets.sync`: every
 *    entry for this environment gives `secrets` its own keys and scope, one
 *    step per scope, so one environment can fill organization and repository
 *    secrets in one run.
 *  - `repo.variables.sync` entries for this environment give Actions variables: each key goes through the `source`
 *    provider's `syncVariables` (repo scope) or `syncOrgVariables`, one call per key, without pruning. An
 *    environment with only variable entries pushes nothing to `secrets` or `deployment`.
 *  - A key that is blank in the vault is skipped in every destination, and a
 *    listed key the vault does not hold is a skipped row.
 *
 * The vault MUST implement `readEnvironment(envId)` (optional method).
 * If it doesn't, the command errors with a hint to populate the keys
 * individually via `holocron new secret` (also planned for v5.1).
 */

import { ConfigError } from "@theholocron/kyber/config";
import { describeError, logReason, style, withSpinner } from "@theholocron/kyber/ui";
import { errorMessage } from "@theholocron/misc-utils";
import type { Logger } from "@theholocron/observability/core";

import type { RepoSecretsSync } from "../../config/index.js";
import { resolvedEnvironment } from "../../config/resolved-environment/index.js";
import { assertSyncableLayer } from "../../credentials-environments/index.js";
import { getLogger } from "../../observability/logger/index.js";
import {
	assertPluginsResolvable,
	type DeploymentTarget,
	PluginLoader,
	type SecretAccess,
	type Secrets,
	type SecretScope,
} from "../../plugin/index.js";
import { accessNote } from "./access-note/index.js";
import type { DeployFilter } from "./deploy-filter/index.js";
import { githubNameProblem } from "./github-name/index.js";
import { restorePem } from "./restore-pem/index.js";
import type {
	RunSecretsSyncInput,
	SecretRoute,
	SyncPrintLine,
	SyncReport,
	SyncRow,
	VariableRoute,
} from "./secrets-sync.type.js";
import { splitDeployKeys } from "./split-deploy-keys/index.js";

/**
 * The `ConfigError` text for a sync that names no destination for `secrets`: the environment, and the environments
 * `repo.secrets.sync` does have an entry for.
 */
function noSecretsEntryMessage(environmentId: string, entries: RepoSecretsSync[]): string {
	const known = [...new Set(entries.map((entry) => resolvedEnvironment(entry)))];
	const list = known.length > 0 ? known.map((name) => JSON.stringify(name)).join(", ") : "none";
	return `no \`repo.secrets.sync\` entry for environment ${JSON.stringify(environmentId)}: a sync with no entry would write every key to the repository's secrets. Environments with an entry: ${list}. Add { environment: ${JSON.stringify(environmentId)}, keys: [...], scope: "repo" } (or layer: "<layer>") to repo.secrets.sync, or name the destination with --github-secret <KEY> (with --github-secret-scope for another scope)`;
}

/** Why there is no `workers` provider: the plugin's own load error when it failed to load (e.g. a missing account id). */
function workersMissing(loader: PluginLoader): string {
	const base = "--worker needs a `workers` provider in holocron.config.ts";
	const failure = loader.loadFailures().find((f) => f.key === "workers");
	return failure ? `${base} (\`${failure.provider}\` failed to load: ${describeError(failure.error)})` : base;
}

export async function runSecretsSync(input: RunSecretsSyncInput): Promise<SyncReport> {
	// `local` and `dev` are never synced, whoever calls: refused before any provider is loaded or the vault is read (#2104).
	await assertSyncableLayer(input.environmentId, {
		repoRoot: input.context.repoRoot,
		...(input.gitExec ? { gitExec: input.gitExec } : {}),
	});
	const print = input.print ?? ((line: string) => console.log(line));
	const logger = input.logger ?? getLogger();
	const loader = input.loader ?? new PluginLoader(input.loaded.resolved, input.context);
	await withSpinner("Loading plugins…", () => loader.load());
	assertPluginsResolvable(loader, "sync secrets");

	logger.info(
		{ environment: input.environmentId, dryRun: (input.context.dryRun ?? false) || undefined },
		"sync secrets: start"
	);

	const dryRun = input.context.dryRun ?? false;

	const toCircleci = input.circleciKeys ?? [];
	const circleciOnly = input.to === "circleci";
	if (circleciOnly) {
		if (toCircleci.length === 0) {
			throw new ConfigError(
				`--to circleci: no \`repo.secrets.sync\` entry with scope "circleci" for environment ${JSON.stringify(input.environmentId)}. Add { environment: ${JSON.stringify(input.environmentId)} (or layer: "<layer>"), scope: "circleci", keys: [...] }`
			);
		}
		if (input.projectId || input.workerScript || input.githubSecretKeys?.length || input.githubSecretScope) {
			throw new ConfigError(
				"--to circleci writes only CircleCI: leave out --project-id, --worker, --github-secret and --github-secret-scope"
			);
		}
	}
	// An environment declared only for variables, or only for CircleCI, is not a deployment's: it would otherwise
	// print a "projectId" skip.
	const noDeployment =
		circleciOnly ||
		(!input.projectId &&
			(((input.variableRoutes?.length ?? 0) > 0 && input.secretRoutes?.length === 0) ||
				(toCircleci.length > 0 && !input.secretRoutes?.length && !input.githubSecretKeys?.length)));
	const wantsDeployment = loader.has("deployment") && !noDeployment && Boolean(input.projectId);
	if ((wantsDeployment || input.workerScript) && !input.deployFilter) {
		// Fail closed, before anything is read: a deployment never gets every key (#2061).
		throw new ConfigError(
			`no \`repo.secrets.deploy\` entry for environment ${JSON.stringify(input.environmentId)}: a deployment or a Worker receives only the keys named by \`keys\` or \`prefix\`, never every key. Add { environment: ${JSON.stringify(input.environmentId)}, prefix: "<PREFIX>_" } (or keys: [...]) to repo.secrets.deploy`
		);
	}
	// Fail closed, before anything is read: with no entry and no destination named on the command line, `secrets`
	// would otherwise receive every key of the environment (#2104).
	const namesSecretsDestination = input.secretRoutes !== undefined || Boolean(input.githubSecretKeys?.length);
	if (!namesSecretsDestination && input.githubSecretScope !== undefined) {
		throw new ConfigError(
			`--github-secret-scope names a scope but no keys: pass the keys to write with --github-secret <KEY>, or declare environment ${JSON.stringify(input.environmentId)} in \`repo.secrets.sync\``
		);
	}
	if (!namesSecretsDestination && !input.projectId && !input.workerScript && toCircleci.length === 0) {
		throw new ConfigError(
			noSecretsEntryMessage(input.environmentId, input.loaded.resolved.repo?.secrets?.sync ?? [])
		);
	}
	// Fail closed, before anything is read: an organization secret is never readable by every repository (#2062).
	for (const route of input.secretRoutes ?? [{ scope: input.githubSecretScope ?? { kind: "repo" } }]) {
		if (route.scope.kind === "organization" && !route.scope.repos?.length) {
			throw new ConfigError(
				`organization secrets (org=${route.scope.name}) need an explicit reader list: declare them in \`repo.secrets.sync\` with \`repos: [...]\` (visibility "selected"), never "all"`
			);
		}
	}
	const targets = input.targets ?? (["production", "preview"] as DeploymentTarget[]);

	print(style.header(`Holocron sync secrets — environment ${input.environmentId}${dryRun ? " (dry-run)" : ""}`));
	print(style.dim(`  vault: ${vaultProviderName(loader)}`));
	print("");

	// ── Read the vault ─────────────────────────────────────────────────
	const vault = loader.get("vault");
	if (!vault.readEnvironment) {
		throw new Error(
			`vault provider (${vault.providerName}) does not implement readEnvironment — sync needs bulk env reads`
		);
	}
	let envVars: Record<string, string>;
	try {
		envVars = await withSpinner(`Reading vault environment ${input.environmentId}…`, () =>
			vault.readEnvironment!(input.environmentId)
		);
	} catch (err) {
		// Printed, not just thrown: the CLI's global handler swallows a plain Error, so a bare throw exits 1 with no message.
		const message = describeError(err);
		print(`  ${style.fail(`could not read vault environment ${input.environmentId}: ${message}`)}`);
		logger.warn({ environment: input.environmentId, reason: logReason(err) }, "sync secrets: vault read failed");
		return summarise(
			[
				{
					destination: `vault:${vault.providerName}`,
					scope: `environment=${input.environmentId}`,
					key: "(all)",
					status: "fail",
					message,
				},
			],
			logger,
			print,
			dryRun
		);
	}
	const keys = Object.keys(envVars).sort();
	print(style.step(`read ${keys.length} keys from vault`));
	print("");
	const deploySplit = input.deployFilter ? splitDeployKeys(keys, input.deployFilter) : undefined;

	const rows: SyncRow[] = [];

	// ── Push to `secrets` (CI/Actions secrets) ─────────────────────────
	if (!circleciOnly && loader.has("secrets")) {
		const secrets = loader.get("secrets");
		// With neither an entry nor a flag naming `secrets` (a deployment or Worker sync), nothing goes to it (#2104).
		const routes =
			input.secretRoutes ??
			(input.githubSecretKeys?.length
				? [{ scope: input.githubSecretScope ?? ({ kind: "repo" } as const), keys: input.githubSecretKeys }]
				: []);
		for (const route of routes) {
			print(style.step(routes.length > 1 ? `secrets (${scopeLabel(route.scope)})` : "secrets"));
			const access = await readAccess(secrets, route.scope, print);
			// No allowlist → every key (original default). With one → only
			// the listed keys, in the order given; an unlisted vault key is
			// skipped for `secrets` entirely (still reaches `deployment`
			// below, if configured).
			for (const key of route.keys ?? keys) {
				const row = await pushRow(
					`secrets:${secrets.providerName}`,
					scopeLabel(route.scope),
					key,
					envVars,
					dryRun,
					async (value) => {
						await secrets.setSecret(withKeptReaders(route, key, access), key, value);
					},
					nameCheck(secrets.providerName)
				);
				// Who can read an organization secret changes with the write: say how, by name, in the dry run too.
				if (access && (row.status === "ok" || row.status === "dry-run")) {
					row.message = accessNote(
						{
							visibility: "selected",
							repos: readersWritten(route, access.wanted, access.current?.get(key.toUpperCase())),
						},
						access.current?.get(key.toUpperCase()),
						access.current !== undefined
					);
				}
				rows.push(row);
				print(formatRow(row));
			}
		}
	}

	// ── Push to CircleCI project environment variables ─────────────────
	if (toCircleci.length > 0) {
		print(style.step("secrets (circleci project)"));
		const destination = "secrets:circleci";
		let circleci: Secrets | undefined;
		try {
			// By name: `secrets` takes one provider, and GitHub is it. This leaves the registry alone.
			circleci = (await loader.loadNamedCapability("circleci", {}, "secrets")) as Secrets;
		} catch (err) {
			// A failing row, so the other destinations still run.
			const row: SyncRow = {
				destination,
				scope: "project",
				key: "(all)",
				status: "fail",
				message: `the circleci plugin could not be loaded: ${describeError(err)}`,
			};
			rows.push(row);
			print(formatRow(row));
		}
		if (circleci) {
			for (const key of toCircleci) {
				const row = await pushRow(destination, "project", key, envVars, dryRun, async (value) => {
					await circleci.setSecret({ kind: "repo" }, key, value);
				});
				rows.push(row);
				print(formatRow(row));
			}
		}
	}

	// ── Push to Actions variables (through `source`) ───────────────────
	// Variables are readable in GitHub afterwards, which is why they come from an environment of their own. Values go
	// through the same `pushRow()` as secrets: a blank is skipped, a dry run writes nothing, nothing is printed.
	const variableRoutes = circleciOnly ? [] : (input.variableRoutes ?? []);
	if (variableRoutes.length > 0) {
		const source = loader.has("source") ? loader.get("source") : undefined;
		for (const route of variableRoutes) {
			const scope = scopeLabel(route.scope);
			print(style.step(`variables (${scope})`));
			const destination = `variables:${source?.providerName ?? "source"}`;
			const org = route.scope.kind === "organization" ? route.scope.name : undefined;
			const unsupported = !source
				? "needs a `source` provider in holocron.config.ts"
				: org === undefined && !source.syncVariables
					? `source provider (${source.providerName}) does not implement syncVariables`
					: org !== undefined && !source.syncOrgVariables
						? `source provider (${source.providerName}) does not implement syncOrgVariables`
						: undefined;
			if (unsupported) {
				const row: SyncRow = { destination, scope, key: "(all)", status: "fail", message: unsupported };
				rows.push(row);
				print(formatRow(row));
				continue;
			}
			for (const key of route.keys) {
				rows.push(
					await pushRow(
						destination,
						scope,
						key,
						envVars,
						dryRun,
						async (value) => {
							// One call per key: a failure is one row, and `prune` is off so nothing else is touched.
							if (org === undefined) await source!.syncVariables!({ [key]: value }, { prune: false });
							else {
								await source!.syncOrgVariables!(
									org,
									{ [key]: { value, visibility: route.visibility ?? "all" } },
									{ prune: false }
								);
							}
						},
						nameCheck(source!.providerName)
					)
				);
				print(formatRow(rows[rows.length - 1]!));
			}
		}
	}

	// ── Push to `deployment` (Vercel env vars) ─────────────────────────
	if (loader.has("deployment") && !noDeployment) {
		const deploy = loader.get("deployment");
		if (!input.projectId) {
			print(style.step("deployment"));
			const row: SyncRow = {
				destination: `deployment:${deploy.providerName}`,
				scope: "no projectId",
				key: "(all)",
				status: "skip",
				message: "projectId required for deployment env-var sync (pass --project-id)",
			};
			rows.push(row);
			print(formatRow(row));
		} else {
			for (const target of targets) {
				print(style.step(`deployment (target=${target})`));
				const destination = `deployment:${deploy.providerName}`;
				reportFiltered(
					destination,
					`target=${target}`,
					deploySplit!.filtered,
					input.deployFilter!,
					rows,
					print
				);
				for (const key of deploySplit!.send) {
					rows.push(
						await pushRow(destination, `target=${target}`, key, envVars, dryRun, async (value) => {
							await deploy.setEnvVar(input.projectId!, target, key, value);
						})
					);
					print(formatRow(rows[rows.length - 1]!));
				}
			}
		}
	}

	// ── Push to a Worker's secret bindings ─────────────────────────────
	if (input.workerScript) {
		const script = input.workerScript;
		print(style.step(`workers (script=${script})`));
		const workers = loader.has("workers") ? loader.get("workers") : undefined;
		if (!workers?.setSecret) {
			const row: SyncRow = {
				destination: "workers",
				scope: `script=${script}`,
				key: "(all)",
				status: "fail",
				message: workers
					? `workers provider (${workers.providerName}) cannot set secrets`
					: workersMissing(loader),
			};
			rows.push(row);
			print(formatRow(row));
		} else {
			reportFiltered(
				`workers:${workers.providerName}`,
				`script=${script}`,
				deploySplit!.filtered,
				input.deployFilter!,
				rows,
				print
			);
			for (const key of deploySplit!.send) {
				rows.push(
					await pushRow(
						`workers:${workers.providerName}`,
						`script=${script}`,
						key,
						envVars,
						dryRun,
						async (value) => {
							await workers.setSecret!(script, key, value);
						}
					)
				);
				print(formatRow(rows[rows.length - 1]!));
			}
		}
	}

	return summarise(rows, logger, print, dryRun);
}

// ── helpers ──────────────────────────────────────────────────────────

/**
 * Record the vault keys a deployment or Worker filter left out: one skipped row each (names only; the value is never
 * read for them) and one line naming them all, so the dry run and the real run show what stayed behind.
 */
function reportFiltered(
	destination: string,
	scope: string,
	filtered: string[],
	filter: DeployFilter,
	rows: SyncRow[],
	print: SyncPrintLine
): void {
	const allowed = [...filter.prefixes.map((p) => `${p}*`), ...filter.keys].join(", ");
	for (const key of filtered) {
		rows.push({
			destination,
			scope,
			key,
			status: "skip",
			message: `filtered: not in repo.secrets.deploy (${allowed})`,
		});
	}
	if (filtered.length > 0)
		print(style.dim(`    · not sent (${filtered.length}, outside ${allowed}): ${filtered.join(", ")}`));
}

/**
 * The scope to write `key` to. With `keepReaders` (#3093) an organization secret keeps the repositories that read it
 * now, so a repository `setup` added is not dropped by the write; if the current readers cannot be read, nothing is
 * written, because GitHub would replace them. Every other route writes the scope as declared.
 */
function withKeptReaders(
	route: SecretRoute,
	key: string,
	access: { wanted: string[]; current?: Map<string, SecretAccess> } | undefined
): SecretScope {
	const { scope } = route;
	if (!route.keepReaders || scope.kind !== "organization" || !access) return scope;
	if (!access.current) {
		throw new Error("keepReaders: could not read who can read this secret now, so its readers were not replaced");
	}
	return { ...scope, repos: readersWritten(route, access.wanted, access.current?.get(key.toUpperCase())) };
}

/** The readers a write leaves: the declared ones, plus (with `keepReaders`) the selected ones it has now. */
function readersWritten(route: SecretRoute, wanted: string[], current: SecretAccess | undefined): string[] {
	if (!route.keepReaders || current?.visibility !== "selected") return wanted;
	return [...new Set([...wanted, ...(current.repos ?? [])])];
}

/**
 * For an organization scope: the readers the entry declares and, when the provider can report them, who can read each
 * secret now (by upper-cased name, since GitHub treats names as case-insensitive). A listing that fails is said once
 * and the write goes on without the difference. `undefined` for any other scope.
 */
async function readAccess(
	secrets: Secrets,
	scope: SecretScope,
	print: SyncPrintLine
): Promise<{ wanted: string[]; current?: Map<string, SecretAccess> } | undefined> {
	if (scope.kind !== "organization") return undefined;
	const wanted = scope.repos!; // checked before the vault is read: an organization route always names its readers
	if (!secrets.listSecretAccess) return { wanted };
	try {
		const found = await secrets.listSecretAccess(scope);
		return { wanted, current: new Map(Object.entries(found).map(([name, a]) => [name.toUpperCase(), a])) };
	} catch (err) {
		print(style.dim(`    · could not read who can read the organization's secrets (${describeError(err)})`));
		return { wanted };
	}
}

/** Log every row, then print and log the summary. Shared by a finished run and one that stopped at the vault. */
function summarise(rows: SyncRow[], logger: Logger, print: SyncPrintLine, dryRun: boolean): SyncReport {
	for (const r of rows) {
		// `key` is a secret NAME, never a value — safe to log. The logger also
		// redacts `secrets[*].value` shapes as defence in depth.
		logger[r.status === "fail" ? "warn" : "info"](
			{
				destination: r.destination,
				scope: r.scope,
				key: r.key,
				status: r.status,
				...(r.message ? { detail: r.message } : {}),
			},
			`sync secrets: ${r.key} → ${r.destination}`
		);
	}

	const summary = rows.reduce(
		(acc, r) => {
			if (r.status === "ok") acc.ok += 1;
			else if (r.status === "fail") acc.fail += 1;
			else if (r.status === "skip") acc.skip += 1;
			else if (r.status === "dry-run") acc.dryRun += 1;
			return acc;
		},
		{ ok: 0, fail: 0, skip: 0, dryRun: 0 }
	);

	logger[summary.fail > 0 ? "warn" : "info"]({ ...summary, keys: rows.length }, "sync secrets: done");

	print("");
	const summaryLine = `${summary.ok} ok, ${summary.fail} fail, ${summary.skip} skipped${
		dryRun ? `, ${summary.dryRun} would-do` : ""
	}`;
	print(summary.fail > 0 ? style.fail(summaryLine) : style.success(summaryLine));

	return { rows, summary };
}

/**
 * One key to one destination. A key the vault does not hold, or holds blank, is a skipped row: a blank is a placeholder
 * for a value still to be found, and pushing it would overwrite a working secret with nothing (which no provider can
 * read back to undo). Everything else goes through {@link runRow}.
 */
async function pushRow(
	destination: string,
	scope: string,
	key: string,
	envVars: Record<string, string>,
	dryRun: boolean,
	body: (value: string) => Promise<void>,
	nameProblem?: (key: string) => string | undefined
): Promise<SyncRow> {
	const problem = nameProblem?.(key);
	if (problem) return { destination, scope, key, status: "skip", message: `invalid name: ${problem}` };
	const value = Object.hasOwn(envVars, key) ? envVars[key] : undefined;
	if (value === undefined) {
		return { destination, scope, key, status: "skip", message: "not in the vault environment" };
	}
	if (value.trim() === "") {
		return { destination, scope, key, status: "skip", message: "blank in the vault environment" };
	}
	// A PEM whose line breaks became spaces (pasted into a one-line vault field) is put back on its lines.
	return runRow(destination, scope, key, dryRun, () => body(restorePem(value)));
}

/** The name check for a destination: GitHub's rules when the provider is `github`, none for any other. */
function nameCheck(providerName: string): ((key: string) => string | undefined) | undefined {
	return providerName === "github" ? githubNameProblem : undefined;
}

async function runRow(
	destination: string,
	scope: string,
	key: string,
	dryRun: boolean,
	body: () => Promise<void>
): Promise<SyncRow> {
	if (dryRun) {
		return { destination, scope, key, status: "dry-run" };
	}
	try {
		await body();
		return { destination, scope, key, status: "ok" };
	} catch (err) {
		return {
			destination,
			scope,
			key,
			status: "fail",
			message: errorMessage(err),
		};
	}
}

function formatRow(row: SyncRow): string {
	const detail = row.message ? style.dim(`  (${row.message})`) : "";
	const label = `${row.key}${detail}`;
	if (row.status === "ok") return `    ${style.success(label)}`;
	if (row.status === "fail") return `    ${style.fail(label)}`;
	if (row.status === "dry-run") return `    ${style.dim(`… ${label}`)}`;
	return `    ${style.dim(`· ${label}`)}`;
}

function scopeLabel(scope: SecretScope | VariableRoute["scope"]): string {
	if (scope.kind === "repo") return "scope=repo";
	if (scope.kind === "organization") return `scope=organization,org=${scope.name}`;
	return `scope=environment,env=${scope.name}`;
}

function vaultProviderName(loader: PluginLoader): string {
	if (!loader.has("vault")) return "<missing>";
	return loader.get("vault").providerName;
}
