import { describe, expect, it, vi } from "vitest";

import { resolveConfig } from "../../config/index.js";
import type { PluginLoader, ReadTokenId } from "../../plugin/index.js";
import type { PluginToken } from "../auth/index.js";
import { readLayerTokenId } from "./read-layer-token-id.js";

const SECRET = "ci-token-VALUE-123";
const gitExec = async () => "git@github.com:acme/demo.git\n";
const TOKEN: PluginToken = { envName: "HOLOCRON_DEMO_TOKEN", keyringKey: "demo" };

interface Fakes {
	environments?: Record<string, Record<string, string>>;
	vault?: boolean;
	readers?: Map<string, ReadTokenId>;
	tokens?: PluginToken[] | Error;
	loadError?: Error;
}

async function run(fakes: Fakes = {}) {
	const environments = fakes.environments ?? { "acme/demo - ci": { HOLOCRON_DEMO_TOKEN: SECRET } };
	const readEnvironment = async (name: string) => {
		const found = environments[name];
		if (!found) throw new Error(`no Environment ${name}`);
		return found;
	};
	const base = {
		has: (key: string) => key === "vault" && fakes.vault !== false,
		get: () => ({
			providerName: "1password",
			readEnvironment,
			readEnvironmentEntries: async (name: string) =>
				Object.entries(await readEnvironment(name)).map(([n, value]) => ({
					name: n,
					value,
					concealed: n === "HOLOCRON_DEMO_TOKEN",
				})),
		}),
	};
	const seen: Array<string | undefined> = [];
	const makeLoader = (context: { cliTokens?: Record<string, string> }) => {
		seen.push(context.cliTokens?.demo);
		return {
			load: async () => {
				if (fakes.loadError) throw fakes.loadError;
			},
			tokenIdReaders: () => fakes.readers ?? new Map(),
		} as unknown as PluginLoader;
	};
	const result = await readLayerTokenId({
		loaded: {
			resolved: resolveConfig({ name: "demo", org: "acme", providers: { vault: "1password" } } as never),
			filepath: "/tmp/x",
		},
		context: { repoRoot: "/tmp" },
		loader: base as unknown as PluginLoader,
		provider: "demo",
		layer: "ci",
		envName: "HOLOCRON_DEMO_TOKEN",
		providerTokens: async () => {
			if (fakes.tokens instanceof Error) throw fakes.tokens;
			return fakes.tokens ?? [TOKEN];
		},
		makeLoader,
		gitExec,
	});
	return { result, seen };
}

describe("readLayerTokenId", () => {
	it("hands the layer's own token to the plugin it rebuilds, and returns the id it reports", async () => {
		const read = vi.fn(async () => "tok_123");
		const { result, seen } = await run({ readers: new Map([["demo", read]]) });
		expect(result).toEqual({ id: "tok_123" });
		expect(seen).toEqual([SECRET]);
		expect(JSON.stringify(result)).not.toContain(SECRET);
	});

	it("puts the Environment's plain values in the process environment only while the plugin reads", async () => {
		const seenPlain: Array<string | undefined> = [];
		const read = async () => {
			seenPlain.push(process.env.DEMO_PLAIN_SETTING);
			return "tok_1";
		};
		await run({
			environments: { "acme/demo - ci": { HOLOCRON_DEMO_TOKEN: SECRET, DEMO_PLAIN_SETTING: "ci-account" } },
			readers: new Map([["demo", read]]),
		});
		expect(seenPlain).toEqual(["ci-account"]);
		expect(process.env.DEMO_PLAIN_SETTING).toBeUndefined();
	});

	it("says so when no vault is configured", async () => {
		const { result } = await run({ vault: false });
		expect(result).toMatchObject({ reason: expect.stringContaining("could not be read") });
	});

	it("says so when the plugin's tokens cannot be read", async () => {
		const { result } = await run({ tokens: new Error("not installed") });
		expect(result).toMatchObject({ reason: expect.stringContaining("not installed") });
	});

	it("says so when the Environment cannot be read", async () => {
		const { result } = await run({ environments: {} });
		expect(result).toMatchObject({ reason: expect.stringContaining("no Environment acme/demo - ci") });
	});

	it("says so when the layer holds a different token of the provider", async () => {
		const { result } = await run({
			tokens: [TOKEN, { envName: "HOLOCRON_DEMO_OTHER", keyringKey: "other" }],
			environments: { "acme/demo - ci": { HOLOCRON_DEMO_OTHER: "other-value" } },
		});
		expect(result).toEqual({ reason: "the ci Environment does not hold HOLOCRON_DEMO_TOKEN" });
	});

	it("says the provider cannot say its token's id when its plugin has no readTokenId", async () => {
		const { result } = await run();
		expect(result).toEqual({ reason: "demo cannot say the id of its token" });
	});

	it("says no id was reported when the vendor cannot tell", async () => {
		const { result } = await run({ readers: new Map([["demo", async () => undefined]]) });
		expect(result).toEqual({ reason: "demo did not report an id for this token" });
	});

	it("refuses an id that is not a plain one", async () => {
		const { result } = await run({ readers: new Map([["demo", async () => "../tokens/x"]]) });
		expect(result).toEqual({ reason: "demo reported something that is not a plain token id" });
	});

	it("reports a throw as a reason with the token scrubbed out of it", async () => {
		const { result } = await run({
			readers: new Map([
				[
					"demo",
					async () => {
						throw new Error(`bad request for ${SECRET}`);
					},
				],
			]),
		});
		expect(result).toEqual({ reason: "demo could not read the id: bad request for [redacted]" });
	});

	it("reports a plugin that will not load as a reason", async () => {
		const { result } = await run({ loadError: new Error("no package") });
		expect(result).toEqual({ reason: "demo could not read the id: no package" });
	});
});
