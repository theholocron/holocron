/**
 * `holocron rotate tokens`: replace the tokens `holocron doctor tokens` reports as due (#2717, spec
 * `tech-token-rotation`). It reads the same rows the doctor does, so the two cannot disagree, lists each token that is
 * past its declared rotation or near its expiry, and for a provider that can make a token runs `provider <name> token`
 * once per token after one question. It revokes nothing and syncs nothing: the CLI cannot write a 1Password Environment,
 * so it cannot know the import and the sync happened. It reads the vendor's id of the token each layer holds now
 * (`readLayerTokenId()`, the plugin's `readTokenId`, handed that token the way `doctor tokens` hands it) and ends with the
 * order of what is left for each replaced token, naming the exact `provider <name> revoke <id>` when the id was read.
 * No token value is printed, logged or returned.
 */
import {
	type CheckRow,
	NonInteractiveError,
	printCheckRows,
	printCheckSummary,
	summariseChecks,
} from "@theholocron/kyber/ui";

import { ENVIRONMENT_LAYERS } from "../../credentials-environments/index.js";
import { getLogger } from "../../observability/logger/index.js";
import { assertPluginsResolvable, PluginLoader } from "../../plugin/index.js";
import { runDoctorTokens } from "../doctor-tokens/index.js";
import { type DueToken, dueTokens } from "../due-tokens/index.js";
import { runProviderToken } from "../provider/provider-token/index.js";
import { readLayerTokenId, type TokenIdResult } from "../token-id/index.js";
import { workspaceProviders } from "../workspace-providers/index.js";
import type { RotateTokensReport, RunRotateTokensInput } from "./rotate-tokens.type.js";

const row = (
	id: string,
	title: string,
	status: CheckRow["status"],
	detail: string,
	problems: string[] = []
): CheckRow => ({
	id: `rotate:${id}`,
	title,
	status,
	detail,
	problems,
});

/** What the plan says about the id of the token a layer holds now. */
const idNote = (found: TokenIdResult): string =>
	"id" in found ? `its id is \`${found.id}\`` : `its id could not be read (${found.reason})`;

/** The last step for a replaced token: the exact revoke command when the old id was read, else where to find it. */
const revokeStep = (d: DueToken, found: TokenIdResult): string =>
	"id" in found
		? `delete the one it replaces with \`holocron provider ${d.provider} revoke ${found.id}\``
		: `delete the one it replaces with \`holocron provider ${d.provider} revoke <old-id>\`; its id could not be read (${found.reason}), so take it from ${d.provider}'s token page`;

const label = (d: DueToken): string => `${d.provider} ${d.envName} (${d.layer})`;

export async function runRotateTokens(input: RunRotateTokensInput): Promise<RotateTokensReport> {
	const print = input.print ?? ((line: string) => console.log(line));
	const dryRun = input.context.dryRun ?? false;
	const shown: CheckRow[] = [];
	const show = (rows: CheckRow[]): void => {
		shown.push(...rows);
		printCheckRows(rows, print);
	};
	const finish = (base: RotateTokensReport["status"]): RotateTokensReport => {
		const summary = summariseChecks(shown);
		printCheckSummary(summary, print);
		const status = summary.fail > 0 ? "fail" : base;
		getLogger().info({ ...summary, status }, "rotate tokens");
		return { status, rows: shown };
	};

	print(`Holocron rotate tokens${dryRun ? " (dry-run)" : ""}`);
	const layers = input.layers ?? [];
	const unknown = layers.find((l) => !(ENVIRONMENT_LAYERS as readonly string[]).includes(l));
	if (unknown !== undefined) {
		show([
			row("layer", "layer", "fail", `\`${unknown}\` is not a layer`, [
				`use one of: ${ENVIRONMENT_LAYERS.join(", ")}`,
			]),
		]);
		return finish("fail");
	}

	/* v8 ignore next -- the real check reads the layers' Environments, which tests replace with `doctor` */
	const check = input.doctor ?? runDoctorTokens;
	const found = await check({
		loaded: input.loaded,
		context: input.context,
		print: () => {},
	});
	const due = dueTokens(found.rows, layers);
	if (due.length === 0) {
		show([row("none", "tokens", "ok", "no token is due")]);
		return finish("ok");
	}

	/* v8 ignore next -- the real loader is only built outside tests, which always inject one */
	const loader = input.loader ?? new PluginLoader(input.loaded.resolved, input.context);
	await loader.load();
	assertPluginsResolvable(loader, "rotate tokens");
	const canMint: boolean[] = [];
	for (const d of due) {
		const mint =
			loader.mintTokens().get(d.provider) ?? (await loader.loadMintToken(d.provider, {}).catch(() => undefined));
		canMint.push(mint !== undefined);
	}
	const replaceable = due.filter((_, i) => canMint[i]);
	/* v8 ignore start -- the real read opens the layers' Environments and plugin packages, which tests replace with `readId` */
	const extras = input.readId ? [] : await workspaceProviders(input.context.repoRoot, input.loaded.resolved);
	const readId =
		input.readId ??
		((i: Parameters<typeof readLayerTokenId>[0]) => readLayerTokenId({ ...i, extraProviders: extras }));
	/* v8 ignore stop */
	// The id of the token each layer holds now, read the way `doctor tokens` hands a plugin that token.
	const ids = new Map<DueToken, TokenIdResult>();
	for (const d of due) {
		ids.set(
			d,
			await readId({
				loaded: input.loaded,
				context: input.context,
				loader,
				provider: d.provider,
				layer: d.layer,
				envName: d.envName,
			})
		);
	}
	show(
		due.map((d, i) =>
			canMint[i]
				? row(
						`${d.layer}:${d.provider}:${d.envName}`,
						label(d),
						"ok",
						`due (${d.problems.join("; ")}); will be replaced through ${d.provider}'s API`
					)
				: row(`${d.layer}:${d.provider}:${d.envName}`, label(d), "fail", `due (${d.problems.join("; ")})`, [
						`${d.provider} cannot make a token through its API: make one in its dashboard and store it with \`holocron new token ${d.provider} <token>\``,
						`the token it holds now: ${idNote(ids.get(d)!)}`,
					])
		)
	);
	if (dryRun || replaceable.length === 0) return finish(dryRun ? "dry-run" : "ok");

	if (!input.yes) {
		if (!input.confirm) throw new NonInteractiveError("pass --yes to replace tokens without a terminal");
		const names = replaceable.map(label).join(", ");
		if (
			!(await input.confirm(
				`Replace ${replaceable.length} token${replaceable.length === 1 ? "" : "s"}: ${names}?`
			))
		) {
			print("  cancelled; nothing was replaced");
			return { status: "cancelled", rows: [] };
		}
	}

	/* v8 ignore next -- the real mint calls a provider's API, which tests replace with `mint` */
	const mint = input.mint ?? runProviderToken;
	for (const d of replaceable) {
		const made = await mint({
			loaded: input.loaded,
			context: input.context,
			provider: d.provider,
			layer: d.layer,
			yes: true,
			loader,
			print,
		});
		const id = `${d.layer}:${d.provider}:${d.envName}`;
		if (made.status === "ok") {
			show([
				row(
					id,
					label(d),
					"ok",
					"a new token was made and handed to the private import file; the old one still works"
				),
				row(
					`next:${id}`,
					"next",
					"skip",
					`after the import: \`holocron sync secrets --env ${d.layer}\`, then ${revokeStep(d, ids.get(d)!)}`
				),
			]);
		} else {
			show([
				row(
					id,
					label(d),
					"fail",
					"the replacement was not made",
					made.rows.filter((r) => r.status === "fail").map((r) => r.detail)
				),
			]);
		}
	}
	return finish("ok");
}
