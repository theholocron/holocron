import { stripVTControlCharacters } from "node:util";

import type { CheckRow } from "@theholocron/kyber/ui";
import { NonInteractiveError } from "@theholocron/kyber/ui";
import { describe, expect, it, vi } from "vitest";

import type { LoadedConfig } from "../../config/index.js";
import { type MintToken, type PluginLoader } from "../../plugin/index.js";
import type { DoctorTokensReport } from "../doctor-tokens/index.js";
import type { ProviderTokenReport } from "../provider/provider-token/index.js";
import type { ReadLayerTokenIdInput } from "../token-id/index.js";
import { runRotateTokens } from "./rotate-tokens.js";
import type { RunRotateTokensInput } from "./rotate-tokens.type.js";

const row = (id: string, status: CheckRow["status"], problems: string[] = []): CheckRow => ({
	id,
	title: id,
	status,
	detail: "",
	problems,
});

const due = (layer: string, provider: string, env = `HOLOCRON_${provider.toUpperCase()}_TOKEN`) =>
	row(`tokens:${layer}:${provider}:${env}`, "fail", ["expiry: expired on 2026-11-01"]);

const report = (rows: CheckRow[]): DoctorTokensReport => ({
	status: "fail",
	rows,
	summary: { ok: 0, fail: rows.length, skip: 0 } as DoctorTokensReport["summary"],
});

function loaderOf(
	minters: string[],
	loadMint: (name: string) => Promise<MintToken | undefined> = async () => undefined
) {
	return {
		load: async () => {},
		mintTokens: () => new Map(minters.map((m) => [m, vi.fn() as unknown as MintToken])),
		loadMintToken: loadMint,
		loadedKeys: () => ["dns"],
		get: () => [{}],
		loadFailures: () => [],
	} as unknown as PluginLoader;
}

const okMint = async (): Promise<ProviderTokenReport> => ({ status: "ok", rows: [] });

function run(over: Partial<RunRotateTokensInput> = {}, rows: CheckRow[] = [due("ci", "cloudflare")]) {
	const lines: string[] = [];
	const mint = vi.fn(okMint);
	const promise = runRotateTokens({
		loaded: { resolved: {} } as LoadedConfig,
		context: { repoRoot: "/tmp/repo" },
		yes: true,
		loader: loaderOf(["cloudflare"]),
		print: (l) => lines.push(stripVTControlCharacters(l)),
		doctor: async () => report(rows),
		mint,
		readId: async () => ({ id: "old-token-id" }),
		...over,
	});
	return { promise, text: () => lines.join("\n"), mint };
}

describe("runRotateTokens", () => {
	it("says so when no token is due", async () => {
		const { promise, text, mint } = run({}, [row("tokens:ci:github:HOLOCRON_READ_TOKEN", "ok")]);
		const result = await promise;
		expect(result.status).toBe("ok");
		expect(text()).toContain("no token is due");
		expect(mint).not.toHaveBeenCalled();
	});

	it("plans, replaces each due token a provider can make, and names what is left to do", async () => {
		const { promise, text, mint } = run();
		const result = await promise;
		expect(result.status).toBe("ok");
		expect(text()).toContain("will be replaced through cloudflare's API");
		expect(mint).toHaveBeenCalledWith(expect.objectContaining({ provider: "cloudflare", layer: "ci", yes: true }));
		expect(text()).toContain("holocron sync secrets --env ci");
		expect(text()).toContain("holocron provider cloudflare revoke old-token-id");
		expect(text()).not.toContain("<old-id>");
	});

	it("reads the id of the token each due layer holds, by provider, layer and variable", async () => {
		const readId = vi.fn(async (_input: ReadLayerTokenIdInput) => ({ id: "x" }));
		const { promise } = run({ readId }, [due("ci", "cloudflare"), due("prod", "vercel")]);
		await promise;
		expect(readId.mock.calls.map(([i]) => [i.provider, i.layer, i.envName])).toEqual([
			["cloudflare", "ci", "HOLOCRON_CLOUDFLARE_TOKEN"],
			["vercel", "prod", "HOLOCRON_VERCEL_TOKEN"],
		]);
	});

	it("falls back to the vendor's page, saying why, when the id could not be read", async () => {
		const { promise, text } = run({
			readId: async () => ({ reason: "cloudflare cannot say the id of its token" }),
		});
		expect((await promise).status).toBe("ok");
		expect(text()).toContain("revoke <old-id>");
		expect(text()).toContain("its id could not be read (cloudflare cannot say the id of its token)");
		expect(text()).toContain("take it from cloudflare's token page");
	});

	it("names the id of a due token that cannot be replaced, or says it could not be read", async () => {
		const found = run({ loader: loaderOf([]) }, [due("ci", "github")]);
		await found.promise;
		expect(found.text()).toContain("the token it holds now: its id is `old-token-id`");
		const lost = run({ loader: loaderOf([]), readId: async () => ({ reason: "no" }) }, [due("ci", "github")]);
		await lost.promise;
		expect(lost.text()).toContain("the token it holds now: its id could not be read (no)");
	});

	it("lists a due token whose provider cannot make one as a failure naming the dashboard, and makes nothing for it", async () => {
		const { promise, text, mint } = run({ loader: loaderOf([]) }, [due("ci", "github")]);
		const result = await promise;
		expect(result.status).toBe("fail");
		expect(text()).toContain("github cannot make a token through its API");
		expect(text()).toContain("holocron new token github <token>");
		expect(mint).not.toHaveBeenCalled();
	});

	it("finds a provider the config does not name by loading it, and treats one that will not load as unable", async () => {
		const loadMint = vi.fn(async (name: string) => {
			if (name === "vercel") return vi.fn() as unknown as MintToken;
			throw new Error("no package");
		});
		const { promise, mint } = run({ loader: loaderOf([], loadMint) }, [due("prod", "vercel"), due("prod", "neon")]);
		const result = await promise;
		expect(result.status).toBe("fail");
		expect(mint).toHaveBeenCalledTimes(1);
		expect(mint).toHaveBeenCalledWith(expect.objectContaining({ provider: "vercel", layer: "prod" }));
	});

	it("plans only on --dry-run: nothing is made and nothing is asked", async () => {
		const confirm = vi.fn(async (_message: string) => true);
		const { promise, text, mint } = run({ context: { repoRoot: "/tmp/repo", dryRun: true }, yes: false, confirm });
		expect((await promise).status).toBe("dry-run");
		expect(text()).toContain("(dry-run)");
		expect(mint).not.toHaveBeenCalled();
		expect(confirm).not.toHaveBeenCalled();
	});

	it("asks once for the whole run, and stops on no", async () => {
		const confirm = vi.fn(async (_message: string) => false);
		const { promise, text, mint } = run({ yes: false, confirm }, [
			due("ci", "cloudflare"),
			due("prod", "cloudflare"),
		]);
		expect((await promise).status).toBe("cancelled");
		expect(confirm).toHaveBeenCalledTimes(1);
		expect(confirm.mock.calls[0]?.[0]).toContain("Replace 2 tokens");
		expect(text()).toContain("cancelled; nothing was replaced");
		expect(mint).not.toHaveBeenCalled();
	});

	it("asks about one token in the singular, and goes ahead on yes", async () => {
		const confirm = vi.fn(async (_message: string) => true);
		const { promise, mint } = run({ yes: false, confirm });
		expect((await promise).status).toBe("ok");
		expect(confirm.mock.calls[0]?.[0]).toContain("Replace 1 token:");
		expect(mint).toHaveBeenCalledTimes(1);
	});

	it("refuses to run without a terminal and without --yes", async () => {
		const err = await run({ yes: false }).promise.catch((e: unknown) => e);
		expect(err).toBeInstanceOf(NonInteractiveError);
	});

	it("reports a replacement that failed, with why, and goes on to the next token", async () => {
		const mint = vi
			.fn<() => Promise<ProviderTokenReport>>()
			.mockResolvedValueOnce({
				status: "fail",
				rows: [{ id: "x", title: "x", status: "fail", detail: "no account id", problems: [] }],
			})
			.mockResolvedValueOnce({ status: "ok", rows: [] });
		const { promise, text } = run({ mint }, [due("ci", "cloudflare"), due("prod", "cloudflare")]);
		const result = await promise;
		expect(result.status).toBe("fail");
		expect(mint).toHaveBeenCalledTimes(2);
		expect(text()).toContain("the replacement was not made");
		expect(text()).toContain("no account id");
	});

	it("limits to the layers asked for", async () => {
		const { promise, mint } = run({ layers: ["prod"] }, [due("ci", "cloudflare"), due("prod", "cloudflare")]);
		await promise;
		expect(mint).toHaveBeenCalledTimes(1);
		expect(mint).toHaveBeenCalledWith(expect.objectContaining({ layer: "prod" }));
	});

	it("refuses a word that is not a layer, before reading anything", async () => {
		const doctor = vi.fn(async () => report([]));
		const { promise, text } = run({ layers: ["staging"], doctor });
		expect((await promise).status).toBe("fail");
		expect(text()).toContain("`staging` is not a layer");
		expect(doctor).not.toHaveBeenCalled();
	});

	it("asks the doctor with its output silenced", async () => {
		const doctor = vi.fn(async () => report([]));
		const { promise, text } = run({ doctor });
		await promise;
		const given = (doctor.mock.calls as unknown as [{ print: (l: string) => void }][])[0]![0];
		given.print("something the doctor says");
		expect(text()).not.toContain("something the doctor says");
	});

	it("prints to the console when no print is given", async () => {
		const log = vi.spyOn(console, "log").mockImplementation(() => {});
		await runRotateTokens({
			loaded: { resolved: {} } as LoadedConfig,
			context: { repoRoot: "/tmp/repo" },
			doctor: async () => report([]),
		});
		expect(log.mock.calls.flat().join("\n")).toContain("no token is due");
		log.mockRestore();
	});
});
