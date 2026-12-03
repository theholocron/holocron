import { stripVTControlCharacters } from "node:util";

import { NonInteractiveError } from "@theholocron/kyber/ui";
import { describe, expect, it, vi } from "vitest";

import type { LoadedConfig } from "../../../config/index.js";
import { type MintToken, type PluginLoader, WorkspaceContextError } from "../../../plugin/index.js";
const realHandOff = vi.hoisted(() => vi.fn(async () => ({ status: "ok" as const })));
vi.mock("../../secret-handoff/index.js", () => ({ handOffSecret: realHandOff }));

import { runProviderToken } from "./provider-token.js";
import type { RunProviderTokenInput } from "./provider-token.type.js";

const SECRET = "cf-secret-value-123";
const now = () => new Date("2026-11-28T12:00:00Z");

const made = {
	value: SECRET,
	envName: "HOLOCRON_CLOUDFLARE_TOKEN",
	id: "tok-9",
	expiresAt: "2027-02-26T12:00:00.000Z",
	notes: ["pages only"],
};

function loaderOf(minters: Record<string, MintToken>, loadMint?: PluginLoader["loadMintToken"]) {
	return {
		load: async () => {},
		mintTokens: () => new Map(Object.entries(minters)),
		loadMintToken: loadMint ?? (async () => undefined),
		loadedKeys: () => ["dns"],
		get: () => [{}],
		loadFailures: () => [],
	} as unknown as PluginLoader;
}

function run(over: Partial<RunProviderTokenInput> = {}, minters?: Record<string, MintToken>) {
	const lines: string[] = [];
	const mint = vi.fn<MintToken>(async () => made);
	const handOff = vi.fn(async () => ({ status: "ok" as const }));
	const promise = runProviderToken({
		loaded: { resolved: {} } as LoadedConfig,
		context: { repoRoot: "/tmp/repo" },
		provider: "cloudflare",
		layer: "ci",
		yes: true,
		loader: loaderOf(minters ?? { cloudflare: mint }),
		print: (l) => lines.push(stripVTControlCharacters(l)),
		handOff,
		resolveEnvironment: async (layer) => `theholocron/holocron - ${layer}`,
		now,
		...over,
	});
	return { promise, text: () => lines.join("\n"), mint, handOff };
}

describe("runProviderToken", () => {
	it("makes the token, hands it to the private import file and never prints it", async () => {
		const { promise, text, mint, handOff } = run();
		const report = await promise;
		expect(report.status).toBe("ok");
		expect(mint).toHaveBeenCalledWith({ name: "holocron-cloudflare-ci-20261128", layer: "ci", now });
		expect(handOff).toHaveBeenCalledWith(
			expect.objectContaining({
				name: "HOLOCRON_CLOUDFLARE_TOKEN",
				value: SECRET,
				base: "/tmp/repo",
				environment: "theholocron/holocron - ci",
			})
		);
		expect(text()).toContain("id tok-9, expires 2027-02-26");
		expect(text()).toContain("pages only");
		expect(text()).toContain("holocron sync secrets --env ci");
		expect(text()).not.toContain(SECRET);
		expect(JSON.stringify(report)).not.toContain(SECRET);
	});

	it("takes a name and a lifetime from the caller, and says when the token never expires", async () => {
		const mint = vi.fn<MintToken>(async () => ({ value: SECRET, envName: "X", notes: [] }));
		const { promise, text } = run({ name: "my-token", expiresInDays: 30 }, { cloudflare: mint });
		await promise;
		expect(mint).toHaveBeenCalledWith(expect.objectContaining({ name: "my-token", expiresInDays: 30 }));
		expect(text()).toContain("no expiry");
	});

	it("uses the real clock for the default name when none is given", async () => {
		const { promise, mint } = run({ now: undefined });
		await promise;
		expect(mint.mock.calls[0]?.[0].name).toMatch(/^holocron-cloudflare-ci-\d{8}$/);
	});

	it("fails for a word that is not a layer, without loading a provider", async () => {
		const { promise, text, mint } = run({ layer: "staging" });
		expect((await promise).status).toBe("fail");
		expect(text()).toContain("`staging` is not a layer");
		expect(mint).not.toHaveBeenCalled();
	});

	it("loads a provider the config does not name, and fails for one that cannot make a token", async () => {
		const loaded = vi.fn<PluginLoader["loadMintToken"]>(async () => undefined);
		const { promise, text } = run({ provider: "linear", loader: loaderOf({}, loaded) });
		expect((await promise).status).toBe("fail");
		expect(loaded).toHaveBeenCalledWith("linear", {});
		expect(text()).toContain("`linear` cannot make a token through its API");
		expect(text()).toContain("holocron new token linear <token>");
	});

	it("makes the token with a provider the config does not name but the plugin can load", async () => {
		const mint = vi.fn<MintToken>(async () => made);
		const { promise } = run({ provider: "vercel", loader: loaderOf({}, async () => mint) });
		expect((await promise).status).toBe("ok");
		expect(mint).toHaveBeenCalled();
	});

	it("reports a provider that fails to load, and lets a missing package through", async () => {
		const broken = run({ loader: loaderOf({}, async () => Promise.reject(new Error("bad options"))) });
		expect((await broken.promise).status).toBe("fail");
		expect(broken.text()).toContain("did not load");
		expect(broken.text()).toContain("bad options");
		const missing = run({
			loader: loaderOf({}, async () => Promise.reject(new WorkspaceContextError("provider", ["@x/y"]))),
		});
		await expect(missing.promise).rejects.toBeInstanceOf(WorkspaceContextError);
	});

	it("plans only on --dry-run: nothing is called or written", async () => {
		const { promise, text, mint, handOff } = run({ context: { repoRoot: "/tmp/repo", dryRun: true }, yes: false });
		expect((await promise).status).toBe("dry-run");
		expect(text()).toContain("would make a ci token named holocron-cloudflare-ci-20261128");
		expect(mint).not.toHaveBeenCalled();
		expect(handOff).not.toHaveBeenCalled();
	});

	it("asks first, and stops on no", async () => {
		const confirm = vi.fn(async () => false);
		const { promise, text, mint } = run({ yes: false, confirm });
		expect((await promise).status).toBe("cancelled");
		expect(confirm).toHaveBeenCalledWith(expect.stringContaining("holocron-cloudflare-ci-20261128"));
		expect(text()).toContain("cancelled; nothing was made");
		expect(mint).not.toHaveBeenCalled();
	});

	it("goes ahead on yes", async () => {
		const { promise, mint } = run({ yes: false, confirm: async () => true });
		expect((await promise).status).toBe("ok");
		expect(mint).toHaveBeenCalled();
	});

	it("refuses to run without a terminal and without --yes", async () => {
		const { promise } = run({ yes: false });
		await expect(promise).rejects.toBeInstanceOf(NonInteractiveError);
	});

	it("reports a provider that refuses as a failing row, scrubbing nothing it was not given", async () => {
		const refused = vi.fn<MintToken>(async () => Promise.reject(new Error("`ci` declares no permissions")));
		const { promise, text, handOff } = run({}, { cloudflare: refused });
		expect((await promise).status).toBe("fail");
		expect(text()).toContain("cloudflare did not make the token");
		expect(text()).toContain("declares no permissions");
		expect(handOff).not.toHaveBeenCalled();
	});

	it("fails and names the token to delete when the value cannot be handed over", async () => {
		const handOff = vi.fn(async () => ({ status: "fail" as const, reason: "not-ignored" }));
		const { promise, text } = run({ handOff });
		const report = await promise;
		expect(report.status).toBe("fail");
		expect(text()).toContain("could not be handed over (not-ignored)");
		expect(text()).toContain("id tok-9");
		expect(text()).not.toContain(SECRET);
	});

	it("names the token without an id when the vendor gave none", async () => {
		const mint = vi.fn<MintToken>(async () => ({ value: SECRET, envName: "X", notes: [] }));
		const handOff = vi.fn(async () => ({ status: "fail" as const }));
		const { promise, text } = run({ handOff }, { cloudflare: mint });
		await promise;
		expect(text()).toContain("could not be handed over (failed)");
		expect(text()).toContain("the token exists at cloudflare and");
	});

	it("passes whether a person can answer on to the hand-off", async () => {
		const { promise, handOff } = run({ interactive: false });
		await promise;
		expect(handOff).toHaveBeenCalledWith(expect.objectContaining({ interactive: false }));
	});

	it("names the layer's Environment from the repository's origin by default", async () => {
		const { promise, handOff } = run({ resolveEnvironment: undefined, context: { repoRoot: process.cwd() } });
		await promise;
		expect(handOff).toHaveBeenCalledWith(expect.objectContaining({ environment: expect.stringMatching(/ - ci$/) }));
	});

	it("hands over through the private import file and prints to the console when nothing is injected", async () => {
		const log = vi.spyOn(console, "log").mockImplementation(() => {});
		try {
			const { promise } = run({ handOff: undefined, print: undefined });
			expect((await promise).status).toBe("ok");
			expect(realHandOff).toHaveBeenCalledWith(expect.objectContaining({ value: SECRET }));
			expect(log).toHaveBeenCalled();
			expect(log.mock.calls.flat().join("\n")).not.toContain(SECRET);
		} finally {
			log.mockRestore();
		}
	});
});
