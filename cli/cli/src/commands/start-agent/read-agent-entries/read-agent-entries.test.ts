import { describe, expect, it, vi } from "vitest";

import type { LoadedConfig } from "../../../config/index.js";
import type { PluginLoader } from "../../../plugin/index.js";
import { readAgentEntries } from "./read-agent-entries.js";
import type { ReadAgentEntriesDeps } from "./read-agent-entries.type.js";

const TOKEN = "ops_service-account-token";
const loaded = { resolved: { org: "acme" }, filepath: "/x" } as unknown as LoadedConfig;

function deps(over: {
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
	const loadConfig = vi.fn(async () => loaded);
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
		expect(d.applyResolvedConfig).toHaveBeenCalledWith({ org: "acme" }, loaded.resolved);
		expect(d.makeLoader).toHaveBeenCalledWith(loaded.resolved, {
			repoRoot: "/repo",
			dryRun: false,
			cliToken: "t",
			org: "acme",
		});
		expect(d.load).toHaveBeenCalled();
	});

	it("leaves the organization out when none was given", async () => {
		const d = deps({});
		await readAgentEntries(input, d.value);
		expect(d.applyResolvedConfig).toHaveBeenCalledWith({}, loaded.resolved);
		expect(d.makeLoader.mock.calls[0]![1]).not.toHaveProperty("org");
	});

	it("says when no vault provider is configured", async () => {
		const d = deps({ hasVault: false });
		await expect(readAgentEntries(input, d.value)).rejects.toThrow(/no `vault` provider is configured/);
	});

	it("says when the vault is configured but returns nothing to read with", async () => {
		const d = deps({ vault: undefined });
		await expect(readAgentEntries(input, d.value)).rejects.toThrow(/no `vault` provider is configured/);
	});

	it("says when the vault cannot list an Environment's entries, naming it", async () => {
		const d = deps({ vault: { providerName: "doppler" } });
		await expect(readAgentEntries(input, d.value)).rejects.toThrow(
			"the `doppler` vault cannot list an Environment's entries"
		);
	});
});
