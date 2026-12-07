/**
 * `holocron provider [<name> [setup|doctor|whoami]]` — what only one provider has. With nothing it lists the providers that
 * return a `setup`, a `doctor` or a `whoami` from `createPlugin`; with a name it lists that provider's; with both it runs one.
 *
 * `doctor` is read-only and fails the run when a row fails. `setup` changes things: `--dry-run` reports what it would
 * change, and without `--dry-run` or `--yes` it asks first (and refuses to run without a terminal). A step that fails is
 * a row, not the end of the run. Whatever the provider prints is scrubbed of the tokens the run was given.
 */

import { confirm } from "@inquirer/prompts";
import {
	describeError,
	NonInteractiveError,
	printCheckRows,
	printCheckSummary,
	sanitizeDetail,
	statusRow,
	stripControl,
	style,
	summariseChecks,
} from "@theholocron/kyber/ui";

import type { ProviderOptions, ResolvedHolocronConfig, ResolvedTuple } from "../../config/index.js";
import { getLogger } from "../../observability/logger/index.js";
import {
	assertPluginsResolvable,
	PluginLoader,
	type ProviderActions,
	type ProviderRow,
	WorkspaceContextError,
} from "../../plugin/index.js";
import { credentialsFailureNote } from "../credentials-failure-hints/index.js";
import { createScrubber } from "../probe/index.js";
import { workspaceProviders } from "../workspace-providers/index.js";
import type { ProviderActionName, ProviderReport, RunProviderInput } from "./provider.type.js";
import { runProviderRevoke } from "./provider-revoke/index.js";
import { runProviderToken } from "./provider-token/index.js";

/** What a plugin returns from `createPlugin`; `token` and `revoke` are its `mintToken` and `revokeToken`, which `runProviderToken()` and `runProviderRevoke()` run. */
const ACTIONS: readonly Exclude<ProviderActionName, "token" | "revoke">[] = ["setup", "doctor", "whoami"];

const fail = (print: (line: string) => void, ...text: string[]): ProviderReport => {
	print(statusRow("fail", text));
	return { status: "fail", rows: [] };
};

/** `linear: setup, doctor` lines for the providers given, sorted by name; `extras` adds `token` and `revoke` where offered. */
function listing(groups: ReadonlyMap<string, ProviderActions>, extras: ReadonlyMap<string, string[]>): string[] {
	const width = Math.max(0, ...[...groups.keys()].map((name) => name.length));
	return [...groups]
		.sort(([a], [b]) => a.localeCompare(b))
		.map(
			([name, actions]) =>
				`  ${name.padEnd(width)}  ${[...ACTIONS.filter((a) => actions[a]), ...(extras.get(name) ?? [])].join(", ")}`
		);
}

/** The options of the first config entry that names `provider`, whichever capability it sits under. */
function configOptions(providers: ResolvedHolocronConfig["providers"], provider: string): ProviderOptions {
	for (const entry of Object.values(providers)) {
		const tuples = entry?.cardinality === "many" ? entry.tuples : entry ? [entry.tuple] : [];
		const found = tuples.find((tuple) => tuple.provider === provider);
		if (found) return found.options;
	}
	return {};
}

/**
 * The actions of the providers a workspace package names and the root does not, loaded by name with the package's
 * options. One that does not load, or offers none, is left out: the listing names what works.
 */
async function workspaceActions(
	loader: PluginLoader,
	tuples: readonly ResolvedTuple[],
	only?: string
): Promise<Map<string, ProviderActions>> {
	const found = new Map<string, ProviderActions>();
	for (const tuple of tuples) {
		if (only !== undefined && tuple.provider !== only) continue;
		try {
			const actions = await loader.loadProviderActions(tuple.provider, tuple.options);
			if (actions.setup || actions.doctor || actions.whoami) found.set(tuple.provider, actions);
		} catch (err) {
			if (err instanceof WorkspaceContextError) throw err;
		}
	}
	return found;
}

export async function runProvider(input: RunProviderInput): Promise<ProviderReport> {
	const print = input.print ?? ((line: string) => console.log(line));
	/* v8 ignore next -- the real loader is only built outside tests, which always inject one */
	const loader = input.loader ?? new PluginLoader(input.loaded.resolved, input.context);
	await loader.load();
	assertPluginsResolvable(loader, "provider");

	const groups = new Map(loader.providerActions());
	// What the CLI runs from a plugin's `mintToken` and `revokeToken`, which are not plugin actions.
	const extras = new Map<string, string[]>();
	for (const name of loader.mintTokens().keys()) extras.set(name, ["token"]);
	for (const name of loader.revokeTokens().keys()) extras.set(name, [...(extras.get(name) ?? []), "revoke"]);
	/* v8 ignore start -- reads the workspace's package configs from disk, which tests replace with `workspaceProviders` */
	const workspaceTuples = async (): Promise<ResolvedTuple[]> =>
		input.workspaceProviders ?? (await workspaceProviders(input.context.repoRoot, input.loaded.resolved));
	/* v8 ignore stop */
	if (input.options && !input.provider) {
		return fail(print, "`--with` needs a provider name", "e.g. `holocron provider linear doctor --with team=ENG`");
	}
	if (!input.provider) {
		for (const [name, found] of await workspaceActions(loader, await workspaceTuples())) {
			if (!groups.has(name)) groups.set(name, found);
		}
		if (groups.size === 0) print("  no configured provider offers `setup`, `doctor` or `whoami`");
		else {
			print(style.header("Providers with their own setup and doctor"));
			for (const line of listing(groups, extras)) print(line);
		}
		return { status: "listed", rows: [] };
	}
	if (input.action === "token") {
		// Not a plugin action: the plugin's `mintToken`, which the CLI runs so it can ask first and hand the value over.
		if (!input.env) {
			return fail(
				print,
				`\`provider ${input.provider} token\` needs \`--env <layer>\``,
				"the layer that will hold the token: local, dev, ci, prod or preview"
			);
		}
		const interactive = input.interactive ?? Boolean(process.stdin.isTTY);
		const report = await runProviderToken({
			loaded: input.loaded,
			context: input.context,
			provider: input.provider,
			layer: input.env,
			options: { ...configOptions(input.loaded.resolved.providers, input.provider), ...input.options },
			...(input.name ? { name: input.name } : {}),
			...(input.expiresInDays === undefined ? {} : { expiresInDays: input.expiresInDays }),
			...(input.yes === undefined ? {} : { yes: input.yes }),
			loader,
			print,
			interactive,
			...(interactive ? { confirm: input.confirm ?? ((message) => confirm({ message, default: false })) } : {}),
		});
		return { status: report.status === "dry-run" ? "ok" : report.status, rows: report.rows };
	}
	if (input.action === "revoke") {
		// Not a plugin action either: the plugin's `revokeToken`, which the CLI runs so it can ask first.
		if (!input.tokenId) {
			return fail(
				print,
				`\`provider ${input.provider} revoke\` needs the token's id`,
				"the id minting or `whoami` printed, never the token's value"
			);
		}
		const interactive = input.interactive ?? Boolean(process.stdin.isTTY);
		const report = await runProviderRevoke({
			loaded: input.loaded,
			context: input.context,
			provider: input.provider,
			id: input.tokenId,
			options: { ...configOptions(input.loaded.resolved.providers, input.provider), ...input.options },
			...(input.yes === undefined ? {} : { yes: input.yes }),
			loader,
			print,
			...(interactive ? { confirm: input.confirm ?? ((message) => confirm({ message, default: false })) } : {}),
		});
		return { status: report.status === "dry-run" ? "ok" : report.status, rows: report.rows };
	}
	let actions: ProviderActions | undefined;
	if (input.options) {
		// Given options: the provider need not be in the config; where it is, they go over its entry's options.
		try {
			actions = await loader.loadProviderActions(input.provider, {
				...configOptions(input.loaded.resolved.providers, input.provider),
				...input.options,
			});
		} catch (err) {
			if (err instanceof WorkspaceContextError) throw err;
			return fail(print, `\`${input.provider}\` did not load`, describeError(err));
		}
		if (!actions.setup && !actions.doctor && !actions.whoami) {
			return fail(print, `\`${input.provider}\` offers none of \`setup\`, \`doctor\` or \`whoami\``);
		}
	} else {
		actions = groups.get(input.provider);
		// Not one the root loaded: a workspace package may name it (Sentinel names `vercel`), with its own options.
		actions ??= (await workspaceActions(loader, await workspaceTuples(), input.provider)).get(input.provider);
	}
	if (!actions) {
		return fail(
			print,
			`no configured provider \`${input.provider}\` offers \`setup\`, \`doctor\` or \`whoami\``,
			groups.size > 0 ? `try: ${[...groups.keys()].sort().join(", ")}` : "none does"
		);
	}
	if (!input.action) {
		for (const line of listing(new Map([[input.provider, actions]]), extras)) print(line);
		return { status: "listed", rows: [] };
	}
	const name = ACTIONS.find((a) => a === input.action);
	const run = name && actions[name];
	if (!name || !run) {
		return fail(
			print,
			`\`${input.provider}\` has no \`${input.action}\``,
			`try: ${[...ACTIONS.filter((a) => actions[a]), ...(extras.get(input.provider) ?? [])].join(", ")}`
		);
	}

	const dryRun = input.context.dryRun ?? false;
	if (name === "setup" && !dryRun && !input.yes) {
		const interactive = input.interactive ?? Boolean(process.stdin.isTTY);
		if (!interactive) {
			throw new NonInteractiveError(
				`\`provider ${input.provider} setup\` changes things on ${input.provider}; pass --yes to run it without asking, or --dry-run to preview`
			);
		}
		const proceed = await (input.confirm ?? ((message) => confirm({ message, default: false })))(
			`provider ${input.provider} setup changes things on ${input.provider}. Continue?`
		);
		if (!proceed) {
			print(`  ${style.skip("cancelled; nothing was changed")}`);
			return { status: "cancelled", rows: [] };
		}
	}

	const scrub = createScrubber(
		[input.context.cliToken, ...Object.values(input.context.cliTokens ?? {})].filter(
			(t): t is string => typeof t === "string"
		)
	);
	const clean = (text: string): string => scrub(sanitizeDetail(stripControl(text)));

	print(style.header(`Holocron provider ${input.provider} ${name}${dryRun ? " (dry-run)" : ""}`));
	print("");
	let rows: ProviderRow[];
	try {
		rows = await run({ dryRun });
	} catch (err) {
		rows = [
			{
				id: `${input.provider}:${name}`,
				title: `${input.provider} ${name}`,
				status: "fail",
				detail: describeError(err),
				problems: [],
			},
		];
	}
	// A `credentials` provider that could not be read was skipped and the lookup went on (the keyring answers), so a
	// failing row may be judging a token that never came from the vault: say why the vault was not read (#3063).
	const fallthrough = credentialsFailureNote(loader.loadFailures());
	const firstFailing = fallthrough ? rows.findIndex((row) => row.status === "fail") : -1;
	rows = rows.map((row, index) => ({
		...row,
		title: clean(row.title),
		detail: clean(row.detail),
		problems: [...row.problems, ...(index === firstFailing && fallthrough ? [fallthrough] : [])].map(clean),
	}));

	printCheckRows(rows, print);
	const summary = summariseChecks(rows);
	printCheckSummary(summary, print);
	const status = summary.fail > 0 ? "fail" : "ok";
	getLogger().info({ ...summary, status }, `provider ${input.provider} ${name}`);
	return { status, rows };
}
