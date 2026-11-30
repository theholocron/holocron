import { stripVTControlCharacters } from "node:util";

import { NonInteractiveError } from "@theholocron/kyber/ui";
import { describe, expect, it, vi } from "vitest";

import type { LoadedConfig } from "../../../config/index.js";
import { type PluginLoader, type RevokeToken, WorkspaceContextError } from "../../../plugin/index.js";
import { runProviderRevoke } from "./provider-revoke.js";
import type { RunProviderRevokeInput } from "./provider-revoke.type.js";

function loaderOf(revokers: Record<string, RevokeToken>, loadRevoke?: PluginLoader["loadRevokeToken"]) {
	return {
		load: async () => {},
		revokeTokens: () => new Map(Object.entries(revokers)),
		loadRevokeToken: loadRevoke ?? (async () => undefined),
		loadedKeys: () => ["dns"],
		get: () => [{}],
		loadFailures: () => [],
	} as unknown as PluginLoader;
}

function run(over: Partial<RunProviderRevokeInput> = {}, revokers?: Record<string, RevokeToken>) {
	const lines: string[] = [];
	const revoke = vi.fn<RevokeToken>(async () => ({ revoked: true, notes: ["swap it first"] }));
	const promise = runProviderRevoke({
		loaded: { resolved: {} } as LoadedConfig,
		context: { repoRoot: "/tmp/repo" },
		provider: "cloudflare",
		id: "tok-9",
		yes: true,
		loader: loaderOf(revokers ?? { cloudflare: revoke }),
		print: (l) => lines.push(stripVTControlCharacters(l)),
		...over,
	});
	return { promise, text: () => lines.join("\n"), revoke };
}

describe("runProviderRevoke", () => {
	it("deletes the token and says so, with the plugin's notes", async () => {
		const { promise, text, revoke } = run();
		const report = await promise;
		expect(report.status).toBe("ok");
		expect(revoke).toHaveBeenCalledWith({ id: "tok-9" });
		expect(text()).toContain("deleted at cloudflare");
		expect(text()).toContain("swap it first");
	});

	it("treats a token the provider no longer has as done", async () => {
		const revoke = vi.fn<RevokeToken>(async () => ({ revoked: false, notes: [] }));
		const { promise, text } = run({}, { cloudflare: revoke });
		expect((await promise).status).toBe("ok");
		expect(text()).toContain("cloudflare no longer has it; nothing to delete");
	});

	it("refuses anything that is not a plain id before a provider is loaded", async () => {
		const load = vi.fn(async () => {});
		const loader = Object.assign(loaderOf({}), { load });
		for (const id of ["", "a/b", "../x", "tok 9", "tok?x=1", "x".repeat(129), "sk-live%2Fabc"]) {
			const { promise, text } = run({ id, loader });
			expect((await promise).status).toBe("fail");
			expect(text()).toContain("that is not a token id");
		}
		expect(load).not.toHaveBeenCalled();
	});

	it("fails when the provider throws, naming why, and keeps the id in the row", async () => {
		const revoke = vi.fn<RevokeToken>(async () => {
			throw new Error("403 forbidden");
		});
		const { promise, text } = run({}, { cloudflare: revoke });
		expect((await promise).status).toBe("fail");
		expect(text()).toContain("cloudflare did not delete the token");
		expect(text()).toContain("403 forbidden");
	});

	it("plans only on --dry-run: nothing is called", async () => {
		const { promise, text, revoke } = run({ context: { repoRoot: "/tmp/repo", dryRun: true } });
		const report = await promise;
		expect(report.status).toBe("dry-run");
		expect(revoke).not.toHaveBeenCalled();
		expect(text()).toContain("would delete token tok-9 at cloudflare");
		expect(text()).toContain("(dry-run)");
	});

	it("asks first, and stops on no", async () => {
		const confirm = vi.fn(async () => false);
		const { promise, text, revoke } = run({ yes: false, confirm });
		expect((await promise).status).toBe("cancelled");
		expect(confirm).toHaveBeenCalledWith("Delete token tok-9 at cloudflare? This cannot be undone.");
		expect(revoke).not.toHaveBeenCalled();
		expect(text()).toContain("cancelled; nothing was deleted");
	});

	it("goes ahead on yes to the question", async () => {
		const { promise, revoke } = run({ yes: false, confirm: async () => true });
		expect((await promise).status).toBe("ok");
		expect(revoke).toHaveBeenCalled();
	});

	it("refuses to run without a terminal and without --yes", async () => {
		const err = await run({ yes: false }).promise.catch((e: unknown) => e);
		expect(err).toBeInstanceOf(NonInteractiveError);
	});

	it("loads a provider the config does not name, with the options it is given", async () => {
		const loaded = vi.fn<RevokeToken>(async () => ({ revoked: true, notes: [] }));
		const loadRevoke = vi.fn(async () => loaded);
		const { promise } = run({ options: { teamId: "t1" }, loader: loaderOf({}, loadRevoke) });
		expect((await promise).status).toBe("ok");
		expect(loadRevoke).toHaveBeenCalledWith("cloudflare", { teamId: "t1" });
		expect(loaded).toHaveBeenCalled();
	});

	it("loads with no options when none are given", async () => {
		const loadRevoke = vi.fn(async () => undefined);
		const { promise } = run({ loader: loaderOf({}, loadRevoke) });
		await promise;
		expect(loadRevoke).toHaveBeenCalledWith("cloudflare", {});
	});

	it("fails for a provider that cannot delete a token, pointing at the dashboard", async () => {
		const { promise, text } = run({ provider: "slack" });
		expect((await promise).status).toBe("fail");
		expect(text()).toContain("cannot delete a token through its API");
		expect(text()).toContain("delete it in the vendor's dashboard");
	});

	it("reports a provider that fails to load, and lets a missing package through", async () => {
		const broken = loaderOf(
			{},
			vi.fn(async () => {
				throw new Error("boom");
			})
		);
		const { promise, text } = run({ loader: broken });
		expect((await promise).status).toBe("fail");
		expect(text()).toContain("`cloudflare` did not load");
		expect(text()).toContain("boom");

		const missing = loaderOf(
			{},
			vi.fn(async () => {
				throw new WorkspaceContextError("provider", ["@theholocron/holocron-plugin-cloudflare"]);
			})
		);
		const err = await run({ loader: missing }).promise.catch((e: unknown) => e);
		expect(err).toBeInstanceOf(WorkspaceContextError);
	});

	it("scrubs the run's own tokens from what a provider says", async () => {
		const revoke = vi.fn<RevokeToken>(async () => {
			throw new Error("bad token sekret-token-value");
		});
		const { promise, text } = run(
			{ context: { repoRoot: "/tmp/repo", cliToken: "sekret-token-value" } },
			{ cloudflare: revoke }
		);
		await promise;
		expect(text()).not.toContain("sekret-token-value");
	});

	it("scrubs the keyed tokens it was given too", async () => {
		const revoke = vi.fn<RevokeToken>(async () => {
			throw new Error("rejected keyed-token-value");
		});
		const { promise, text } = run(
			{ context: { repoRoot: "/tmp/repo", cliTokens: { cloudflare: "keyed-token-value" } } },
			{ cloudflare: revoke }
		);
		await promise;
		expect(text()).not.toContain("keyed-token-value");
	});

	it("prints to the console when no print is given", async () => {
		const log = vi.spyOn(console, "log").mockImplementation(() => {});
		await runProviderRevoke({
			loaded: { resolved: {} } as LoadedConfig,
			context: { repoRoot: "/tmp/repo" },
			provider: "cloudflare",
			id: "tok-9",
			yes: true,
			loader: loaderOf({ cloudflare: async () => ({ revoked: true, notes: [] }) }),
		});
		expect(log.mock.calls.flat().join("\n")).toContain("deleted at cloudflare");
		log.mockRestore();
	});
});
