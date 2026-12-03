/**
 * `holocron provider <name> token --env <layer>`: make a token through the provider's own API and hand it to the
 * private import file, so nobody visits the vendor's page for it (#2682, spec `tech-token-minting`). The provider
 * decides what the token may do from its own declaration for the layer (`PluginToken.expect`) and refuses a layer that
 * declares none. The value goes only to the private import file (`handOffSecret()`, mode 0600, never overwritten, deleted
 * once imported); no row, log or return value carries it, and the output is scrubbed of it as well. The old token is
 * never revoked here.
 */
import {
	describeError,
	NonInteractiveError,
	printCheckRows,
	printCheckSummary,
	summariseChecks,
} from "@theholocron/kyber/ui";

import { ENVIRONMENT_LAYERS } from "../../../credentials-environments/index.js";
import { getLogger } from "../../../observability/logger/index.js";
import {
	assertPluginsResolvable,
	type MintToken,
	PluginLoader,
	type ProviderRow,
	WorkspaceContextError,
} from "../../../plugin/index.js";
import { createScrubber } from "../../probe/index.js";
import { handOffSecret } from "../../secret-handoff/index.js";
import { resolveEnvironmentId } from "../../secrets-sync/resolve-environment-id/index.js";
import type { ProviderTokenReport, RunProviderTokenInput } from "./provider-token.type.js";

const row = (
	id: string,
	title: string,
	status: ProviderRow["status"],
	detail: string,
	problems: string[] = []
): ProviderRow => ({
	id: `provider-token:${id}`,
	title,
	status,
	detail,
	problems,
});

/** `20261128` of a date. */
const stamp = (d: Date): string => d.toISOString().slice(0, 10).replaceAll("-", "");

export async function runProviderToken(input: RunProviderTokenInput): Promise<ProviderTokenReport> {
	const print = input.print ?? ((line: string) => console.log(line));
	const dryRun = input.context.dryRun ?? false;
	const { provider, layer } = input;
	const finish = (
		status: ProviderTokenReport["status"],
		rows: ProviderRow[],
		secrets: string[] = []
	): ProviderTokenReport => {
		const scrub = createScrubber(secrets);
		const clean = rows.map((r) => ({
			...r,
			title: scrub(r.title),
			detail: scrub(r.detail),
			problems: r.problems.map(scrub),
		}));
		printCheckRows(clean, print);
		const summary = summariseChecks(clean);
		printCheckSummary(summary, print);
		getLogger().info({ ...summary, provider, layer, status }, `provider ${provider} token`);
		return { status, rows: clean };
	};

	print(`Holocron provider ${provider} token (${layer})${dryRun ? " (dry-run)" : ""}`);
	if (!(ENVIRONMENT_LAYERS as readonly string[]).includes(layer)) {
		return finish("fail", [
			row("layer", "layer", "fail", `\`${layer}\` is not a layer`, [
				`use one of: ${ENVIRONMENT_LAYERS.join(", ")}`,
			]),
		]);
	}

	/* v8 ignore next -- the real loader is only built outside tests, which always inject one */
	const loader = input.loader ?? new PluginLoader(input.loaded.resolved, input.context);
	await loader.load();
	assertPluginsResolvable(loader, "provider");
	let mint: MintToken | undefined = loader.mintTokens().get(provider);
	if (!mint) {
		try {
			mint = await loader.loadMintToken(provider, input.options ?? {});
		} catch (err) {
			if (err instanceof WorkspaceContextError) throw err;
			return finish("fail", [
				row("provider", `${provider}`, "fail", `\`${provider}\` did not load`, [describeError(err)]),
			]);
		}
	}
	if (!mint) {
		return finish("fail", [
			row("provider", provider, "fail", `\`${provider}\` cannot make a token through its API`, [
				`make one by hand, then store it with \`holocron new token ${provider} <token>\``,
			]),
		]);
	}

	const now = input.now ?? (() => new Date());
	const name = input.name ?? `holocron-${provider}-${layer}-${stamp(now())}`;
	if (dryRun) {
		return finish("dry-run", [
			row(
				"plan",
				name,
				"ok",
				`would make a ${layer} token named ${name} through ${provider}'s API and hand it to the private import file; nothing was called`
			),
		]);
	}

	if (!input.yes) {
		if (!input.confirm) throw new NonInteractiveError("pass --yes to make a token without a terminal");
		if (!(await input.confirm(`Make a new ${layer} token named ${name} through ${provider}'s API?`))) {
			print("  cancelled; nothing was made");
			return { status: "cancelled", rows: [] };
		}
	}

	let made;
	try {
		made = await mint({
			name,
			layer: layer as Parameters<MintToken>[0]["layer"],
			...(input.expiresInDays === undefined ? {} : { expiresInDays: input.expiresInDays }),
			now,
		});
	} catch (err) {
		return finish("fail", [row("mint", name, "fail", `${provider} did not make the token`, [describeError(err)])]);
	}

	const rows: ProviderRow[] = [
		row(
			"minted",
			name,
			"ok",
			[made.id ? `id ${made.id}` : "", made.expiresAt ? `expires ${made.expiresAt.slice(0, 10)}` : "no expiry"]
				.filter(Boolean)
				.join(", ")
		),
		...made.notes.map((note, i) => row(`note-${i + 1}`, "note", "skip", note)),
	];

	const environment = await (input.resolveEnvironment ?? ((l, repoRoot) => resolveEnvironmentId(l, { repoRoot })))(
		layer,
		input.context.repoRoot
	);
	const handed = await (input.handOff ?? handOffSecret)({
		name: made.envName,
		value: made.value,
		base: input.context.repoRoot,
		print,
		environment,
		...(input.interactive === undefined ? {} : { interactive: input.interactive }),
	});
	if (handed.status === "fail") {
		rows.push(
			row(
				"hand-off",
				made.envName,
				"fail",
				`the value of ${made.envName} could not be handed over (${handed.reason ?? "failed"})`,
				[
					`the token exists at ${provider}${made.id ? ` (id ${made.id})` : ""} and its value cannot be shown again: delete it there and run the command again`,
				]
			)
		);
		return finish("fail", rows, [made.value]);
	}
	rows.push(
		row("hand-off", made.envName, "ok", `handed to the private import file for the \`${environment}\` Environment`),
		row(
			"next",
			"next",
			"skip",
			`send it where it runs with \`holocron sync secrets --env ${layer}\` (or \`holocron sync <app> --env ${layer}\`), then revoke the token it replaces at ${provider}`
		)
	);
	return finish("ok", rows, [made.value]);
}
