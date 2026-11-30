/**
 * `holocron provider <name> revoke <id>`: delete a token through the provider's own API, the step after minting and
 * importing its replacement (#2682, spec `tech-token-minting`). It takes the vendor's id for the token (what minting and
 * `whoami` print), never a value, and refuses anything that is not a plain id before a provider is loaded, so an id can
 * never reach a request path as anything but one segment. Deleting is irreversible, so it always asks (`--yes` skips the
 * question, `--dry-run` calls nothing, no terminal without `--yes` is a `NonInteractiveError`). A token the vendor no
 * longer has is a success that says so, and a plugin refuses the token the call itself is made with.
 */
import {
	describeError,
	NonInteractiveError,
	printCheckRows,
	printCheckSummary,
	summariseChecks,
} from "@theholocron/kyber/ui";

import { getLogger } from "../../../observability/logger/index.js";
import {
	assertPluginsResolvable,
	PluginLoader,
	type ProviderRow,
	type RevokeToken,
	WorkspaceContextError,
} from "../../../plugin/index.js";
import { createScrubber } from "../../probe/index.js";
import type { ProviderRevokeReport, RunProviderRevokeInput } from "./provider-revoke.type.js";

/** A vendor's token id: letters, digits and `._:-`, so it is one path segment and nothing that could change a request. */
export const TOKEN_ID = /^[A-Za-z0-9._:-]{1,128}$/;

const row = (
	id: string,
	title: string,
	status: ProviderRow["status"],
	detail: string,
	problems: string[] = []
): ProviderRow => ({
	id: `provider-revoke:${id}`,
	title,
	status,
	detail,
	problems,
});

export async function runProviderRevoke(input: RunProviderRevokeInput): Promise<ProviderRevokeReport> {
	const print = input.print ?? ((line: string) => console.log(line));
	const dryRun = input.context.dryRun ?? false;
	const { provider, id } = input;
	const scrub = createScrubber(
		[input.context.cliToken, ...Object.values(input.context.cliTokens ?? {})].filter(
			(t): t is string => typeof t === "string"
		)
	);
	const finish = (status: ProviderRevokeReport["status"], rows: ProviderRow[]): ProviderRevokeReport => {
		const clean = rows.map((r) => ({
			...r,
			title: scrub(r.title),
			detail: scrub(r.detail),
			problems: r.problems.map(scrub),
		}));
		printCheckRows(clean, print);
		const summary = summariseChecks(clean);
		printCheckSummary(summary, print);
		getLogger().info({ ...summary, provider, status }, `provider ${provider} revoke`);
		return { status, rows: clean };
	};

	print(`Holocron provider ${provider} revoke${dryRun ? " (dry-run)" : ""}`);
	if (!TOKEN_ID.test(id)) {
		return finish("fail", [
			row("id", "token id", "fail", "that is not a token id", [
				"give the id minting or `whoami` printed (letters, digits and . _ : -), never the token's value",
			]),
		]);
	}

	/* v8 ignore next -- the real loader is only built outside tests, which always inject one */
	const loader = input.loader ?? new PluginLoader(input.loaded.resolved, input.context);
	await loader.load();
	assertPluginsResolvable(loader, "provider");
	let revoke: RevokeToken | undefined = loader.revokeTokens().get(provider);
	if (!revoke) {
		try {
			revoke = await loader.loadRevokeToken(provider, input.options ?? {});
		} catch (err) {
			if (err instanceof WorkspaceContextError) throw err;
			return finish("fail", [
				row("provider", provider, "fail", `\`${provider}\` did not load`, [describeError(err)]),
			]);
		}
	}
	if (!revoke) {
		return finish("fail", [
			row("provider", provider, "fail", `\`${provider}\` cannot delete a token through its API`, [
				"delete it in the vendor's dashboard",
			]),
		]);
	}

	if (dryRun) {
		return finish("dry-run", [
			row(
				"plan",
				id,
				"ok",
				`would delete token ${id} at ${provider} through its API; it cannot be undone; nothing was called`
			),
		]);
	}

	if (!input.yes) {
		if (!input.confirm) throw new NonInteractiveError("pass --yes to revoke a token without a terminal");
		if (!(await input.confirm(`Delete token ${id} at ${provider}? This cannot be undone.`))) {
			print("  cancelled; nothing was deleted");
			return { status: "cancelled", rows: [] };
		}
	}

	let done;
	try {
		done = await revoke({ id });
	} catch (err) {
		return finish("fail", [
			row("revoke", id, "fail", `${provider} did not delete the token`, [describeError(err)]),
		]);
	}
	return finish("ok", [
		row(
			"revoked",
			id,
			"ok",
			done.revoked ? `deleted at ${provider}` : `${provider} no longer has it; nothing to delete`
		),
		...done.notes.map((note, i) => row(`note-${i + 1}`, "note", "skip", note)),
	]);
}
