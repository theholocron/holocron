import { describe, expect, it } from "vitest";

import type { Vault } from "../../../../plugin/index.js";
import { readInstanceEnvironment } from "./read-instance-environment.js";

const vaultOf = (entries: { name: string; value: string; concealed: boolean }[]): Partial<Vault> => ({
	providerName: "1password",
	readEnvironmentEntries: async () => entries,
});

const failing = (message: string): Partial<Vault> => ({
	providerName: "1password",
	readEnvironmentEntries: async () => {
		throw new Error(message);
	},
});

describe("readInstanceEnvironment", () => {
	it("is unreadable, saying why, with no vault provider", async () => {
		expect(await readInstanceEnvironment({ vault: undefined, environment: "e" })).toEqual({
			status: "unreadable",
			reason: "no vault provider is configured",
		});
	});

	it("is unreadable when the vault cannot tell a concealed value from a visible one", async () => {
		const result = await readInstanceEnvironment({ vault: { providerName: "doppler" } as Vault, environment: "e" });
		expect(result).toEqual({
			status: "unreadable",
			reason: "doppler cannot tell a concealed value from a visible one",
		});
	});

	it("reports each entry as blank or not and concealed or not, and gives a value only for a wanted visible one", async () => {
		const vault = vaultOf([
			{ name: "HOLOCRON_AXIOM_ORG", value: "the-holocron", concealed: false },
			{ name: "SENTINEL_REPO", value: "theholocron/holocron", concealed: false },
			{ name: "HOLOCRON_DISCORD_BOT_TOKEN", value: "secret-token", concealed: true },
			{ name: "EMPTY", value: "", concealed: false },
		]) as Vault;
		const result = await readInstanceEnvironment({
			vault,
			environment: "e",
			valuesFor: ["HOLOCRON_AXIOM_ORG", "HOLOCRON_DISCORD_BOT_TOKEN"],
		});
		expect(result).toEqual({
			status: "ok",
			entries: {
				HOLOCRON_AXIOM_ORG: { blank: false, concealed: false, value: "the-holocron" },
				SENTINEL_REPO: { blank: false, concealed: false },
				HOLOCRON_DISCORD_BOT_TOKEN: { blank: false, concealed: true },
				EMPTY: { blank: true, concealed: false },
			},
		});
		// A concealed value is never handed over, even when it was asked for.
		expect(JSON.stringify(result)).not.toContain("secret-token");
	});

	it("gives no value at all when none was asked for", async () => {
		const vault = vaultOf([{ name: "A", value: "visible", concealed: false }]) as Vault;
		expect(await readInstanceEnvironment({ vault, environment: "e" })).toEqual({
			status: "ok",
			entries: { A: { blank: false, concealed: false } },
		});
	});

	it("is missing when 1Password says the Environment couldn't be found", async () => {
		const vault = failing(
			"1Password environment secret list e failed: [ERROR] environment couldn't be found"
		) as Vault;
		expect(await readInstanceEnvironment({ vault, environment: "e" })).toEqual({ status: "missing" });
		const other = failing("environment could not be found") as Vault;
		expect(await readInstanceEnvironment({ vault: other, environment: "e" })).toEqual({ status: "missing" });
	});

	it("is unreadable, with the reason, for any other failure", async () => {
		const vault = failing("1Password environment secret list e failed: you are not signed in") as Vault;
		expect(await readInstanceEnvironment({ vault, environment: "e" })).toEqual({
			status: "unreadable",
			reason: "1Password environment secret list e failed: you are not signed in",
		});
	});
});
