import { describe, expect, it, vi } from "vitest";

import type { LoadedConfig } from "../../../config/index.js";
import type { PluginLoader } from "../../../plugin/index.js";
import { readAgentEntries } from "./read-agent-entries.js";
import type { ReadAgentEntriesDeps } from "./read-agent-entries.type.js";

const TOKEN = "ops_service-account-token";
const loaded = { resolved: { org: "acme" }, filepath: "/x" } as unknown as LoadedConfig;

/** A config that declares its own vault, as `theholocron/holocron` does. */
const declaredVault = {
	cardinality: "single",
	tuple: { provider: "doppler", packageName: "@theholocron/holocron-plugin-doppler", options: {} },
};
const loadedWithVault = {
	resolved: { org: "acme", providers: { vault: declaredVault } },
	filepath: "/x",
} as unknown as LoadedConfig;

function deps(over: {
	config?: LoadedConfig;
	env?: Record<string, string | undefined>;
	vault?: unknown;
	hasVault?: boolean;
	seen?: { token?: string | undefined; environment?: string | undefined };
}) {
	const env = over.env ?? {};
	const entries = [{ name: "HOLOCRON_READ_TOKEN", value: "v", concealed: true }];
	const vault =
		"vault" in over
			? over.vault
			: {
					providerName: "1password",
					readEnvironmentEntries: vi.fn(async () => {
						if (over.seen) {
							over.seen.token = env["OP_SERVICE_ACCOUNT_TOKEN"];
							over.seen.environment = env["HOLOCRON_ENVIRONMENT"];
						}
						return entries;
					}),
				};
	const load = vi.fn(async () => undefined);
	const makeLoader = vi.fn(
		(_resolved: unknown, _context: unknown) =>
			({ load, has: () => over.hasVault !== false, get: () => vault }) as unknown as PluginLoader
	);
	const applyResolvedConfig = vi.fn();
	const loadConfig = vi.fn(async () => over.config ?? loaded);
	const value: ReadAgentEntriesDeps = { env, loadConfig, applyResolvedConfig, makeLoader };
	return { value, env, entries, makeLoader, applyResolvedConfig, loadConfig, load, vault };
}

const input = { environment: "acme/demo - agent", token: TOKEN, cwd: "/repo", tokens: { cliToken: "t" } };

describe("readAgentEntries", () => {
	it("reads the Environment with the token set for the read only, and the agent layer named", async () => {
		const seen: { token?: string | undefined; environment?: string | undefined } = {};
		const d = deps({ env: { OP_SERVICE_ACCOUNT_TOKEN: undefined }, seen });
		const result = await readAgentEntries(input, d.value);
		expect(result).toEqual(d.entries);
		expect(seen).toEqual({ token: TOKEN, environment: "agent" });
		expect(
			(d.vault as { readEnvironmentEntries: ReturnType<typeof vi.fn> }).readEnvironmentEntries
		).toHaveBeenCalledWith("acme/demo - agent");
	});

	it("removes the token and the layer again afterwards, and puts back what was there", async () => {
		const d = deps({ env: { HOLOCRON_ENVIRONMENT: "development" } });
		await readAgentEntries(input, d.value);
		expect(d.env["OP_SERVICE_ACCOUNT_TOKEN"]).toBeUndefined();
		expect("OP_SERVICE_ACCOUNT_TOKEN" in d.env).toBe(false);
		expect(d.env["HOLOCRON_ENVIRONMENT"]).toBe("development");
	});

	it("sets the bare ENVIRONMENT beside HOLOCRON_ENVIRONMENT for the read, and puts back what was there", async () => {
		const seen: string[] = [];
		const d = deps({ env: { ENVIRONMENT: "production" } });
		(d.vault as { readEnvironmentEntries: ReturnType<typeof vi.fn> }).readEnvironmentEntries.mockImplementation(
			async () => {
				seen.push(d.env["ENVIRONMENT"] ?? "", d.env["HOLOCRON_ENVIRONMENT"] ?? "");
				return d.entries;
			}
		);
		await readAgentEntries(input, d.value);
		expect(seen).toEqual(["agent", "agent"]);
		expect(d.env["ENVIRONMENT"]).toBe("production");
		expect("HOLOCRON_ENVIRONMENT" in d.env).toBe(false);
	});

	it("puts back a token that was already there", async () => {
		const d = deps({ env: { OP_SERVICE_ACCOUNT_TOKEN: "ops_the-persons-own" } });
		await readAgentEntries(input, d.value);
		expect(d.env["OP_SERVICE_ACCOUNT_TOKEN"]).toBe("ops_the-persons-own");
	});

	it("removes the token even when the read throws", async () => {
		const d = deps({
			vault: {
				providerName: "1password",
				readEnvironmentEntries: async () => {
					throw new Error("op: not authorized");
				},
			},
		});
		await expect(readAgentEntries(input, d.value)).rejects.toThrow("op: not authorized");
		expect("OP_SERVICE_ACCOUNT_TOKEN" in d.env).toBe(false);
		expect("HOLOCRON_ENVIRONMENT" in d.env).toBe(false);
	});

	it("loads the config in the working directory and builds the loader with the tokens and the organization", async () => {
		const d = deps({});
		await readAgentEntries({ ...input, org: "acme" }, d.value);
		expect(d.loadConfig).toHaveBeenCalledWith("/repo");
		// the config as the repo wrote it goes to the process; the loader gets it with the default vault added
		expect(d.applyResolvedConfig).toHaveBeenCalledWith({ org: "acme" }, loaded.resolved);
		expect(d.makeLoader).toHaveBeenCalledWith(expect.objectContaining({ org: "acme" }), {
			repoRoot: "/repo",
			dryRun: false,
			cliToken: "t",
			org: "acme",
		});
		expect(d.load).toHaveBeenCalled();
	});

	describe("the vault (holocron#3152)", () => {
		it("reads through 1Password when the config declares no vault", async () => {
			const d = deps({});
			await readAgentEntries(input, d.value);

			const resolved = d.makeLoader.mock.calls[0]![0] as {
				providers: { vault: { cardinality: string; tuple: { provider: string; packageName: string } } };
			};
			expect(resolved.providers.vault.cardinality).toBe("single");
			expect(resolved.providers.vault.tuple).toMatchObject({
				provider: "1password",
				packageName: "@theholocron/holocron-plugin-1password",
			});
		});

		it("keeps the other providers when it adds the default", async () => {
			const github = { cardinality: "single", tuple: { provider: "github", packageName: "x", options: {} } };
			const d = deps({
				config: {
					resolved: { org: "acme", providers: { source: github } },
					filepath: "/x",
				} as unknown as LoadedConfig,
			});
			await readAgentEntries(input, d.value);

			const { providers } = d.makeLoader.mock.calls[0]![0] as { providers: Record<string, unknown> };
			expect(providers["source"]).toBe(github);
			expect(Object.keys(providers).sort()).toEqual(["source", "vault"]);
		});

		it("leaves the loaded config as the repo wrote it", async () => {
			const d = deps({});
			await readAgentEntries(input, d.value);
			expect(loaded.resolved).toEqual({ org: "acme" });
		});

		it("uses a vault the config declares as it is", async () => {
			const d = deps({ config: loadedWithVault });
			await readAgentEntries(input, d.value);
			expect(d.makeLoader.mock.calls[0]![0]).toBe(loadedWithVault.resolved);
		});

		it("names the package to install when the default's plugin could not be loaded", async () => {
			const d = deps({ hasVault: false });
			const error = await readAgentEntries(input, d.value).catch((e: unknown) => e);
			expect(error).toBeInstanceOf(Error);
			expect((error as Error).message).toMatch(/no `vault` provider is declared/);
			expect((error as Error).message).toContain("@theholocron/holocron-plugin-1password");
			expect((error as Error).message).toContain("catalogs.holocron");
		});

		it("names the first package when the vault entry is a list, which the type allows", async () => {
			const asList = {
				cardinality: "many",
				tuples: [
					{ provider: "doppler", packageName: "@theholocron/holocron-plugin-doppler", options: {} },
					{ provider: "infisical", packageName: "@theholocron/holocron-plugin-infisical", options: {} },
				],
			};
			const d = deps({
				config: {
					resolved: { org: "acme", providers: { vault: asList } },
					filepath: "/x",
				} as unknown as LoadedConfig,
				hasVault: false,
			});
			const error = await readAgentEntries(input, d.value).catch((e: unknown) => e);
			expect((error as Error).message).toContain("@theholocron/holocron-plugin-doppler");
			expect((error as Error).message).not.toContain("infisical");
		});

		it("names the package when a declared vault could not be loaded", async () => {
			const d = deps({ config: loadedWithVault, hasVault: false });
			const error = await readAgentEntries(input, d.value).catch((e: unknown) => e);
			expect((error as Error).message).toMatch(/the `vault` provider could not be loaded/);
			expect((error as Error).message).toContain("@theholocron/holocron-plugin-doppler");
		});
	});

	it("leaves the organization out when none was given", async () => {
		const d = deps({});
		await readAgentEntries(input, d.value);
		expect(d.applyResolvedConfig).toHaveBeenCalledWith({}, loaded.resolved);
		expect(d.makeLoader.mock.calls[0]![1]).not.toHaveProperty("org");
	});

	it("says when the vault loaded but returns nothing to read with", async () => {
		const d = deps({ vault: undefined });
		await expect(readAgentEntries(input, d.value)).rejects.toThrow(/no `vault` provider is declared/);
	});

	it("says when the vault cannot list an Environment's entries, naming it", async () => {
		const d = deps({ vault: { providerName: "doppler" } });
		await expect(readAgentEntries(input, d.value)).rejects.toThrow(
			"the `doppler` vault cannot list an Environment's entries"
		);
	});
});
