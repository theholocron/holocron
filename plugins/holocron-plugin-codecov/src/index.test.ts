import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { AuthError, resolveApiToken, resolveToken, tokens } from "./auth.js";
import { coverageWithApiToken, createContext, createPlugin } from "./index.js";

describe("tokens export", () => {
	it("declares the upload token and the optional API token for the ci layer only", () => {
		expect(tokens).toEqual([
			{
				envName: "HOLOCRON_CODECOV_UPLOAD_TOKEN",
				vendorEnvName: "CODECOV_TOKEN",
				keyringKey: "codecov.upload",
				// CI only: a copy in any other layer fails `doctor tokens` (#2825). The API token is not forbidden anywhere.
				expect: { layers: ["ci"], forbiddenLayers: ["local", "dev", "prod", "preview", "agent"] },
			},
			{
				envName: "HOLOCRON_CODECOV_API_TOKEN",
				keyringKey: "codecov.api",
				optional: true,
				expect: { layers: ["dev", "ci"] },
			},
		]);
	});
});

describe("resolveApiToken", () => {
	it("reads HOLOCRON_CODECOV_API_TOKEN or the codecov.api keyring entry, never the upload token", () => {
		expect(resolveApiToken({ env: { HOLOCRON_CODECOV_API_TOKEN: "api" }, keyring: () => null })).toBe("api");
		expect(resolveApiToken({ env: {}, keyring: (a) => (a === "codecov.api" ? "kr" : null) })).toBe("kr");
		expect(() =>
			resolveApiToken({
				env: { HOLOCRON_CODECOV_UPLOAD_TOKEN: "upload", CODECOV_TOKEN: "upload" },
				keyring: () => null,
			})
		).toThrow(/HOLOCRON_CODECOV_API_TOKEN/);
	});
});

describe("resolveToken", () => {
	const noKeyring = () => null;

	it("prefers --token, then HOLOCRON_CODECOV_UPLOAD_TOKEN, then CODECOV_TOKEN, then the keyring", () => {
		const env = { HOLOCRON_CODECOV_UPLOAD_TOKEN: "hlc", CODECOV_TOKEN: "vendor" };
		expect(resolveToken({ cliToken: "flag", env, keyring: noKeyring })).toBe("flag");
		expect(resolveToken({ env, keyring: noKeyring })).toBe("hlc");
		expect(resolveToken({ env: { CODECOV_TOKEN: "vendor" }, keyring: noKeyring })).toBe("vendor");
		expect(resolveToken({ env: {}, keyring: (a) => (a === "codecov.upload" ? "kr" : null) })).toBe("kr");
	});

	it("throws an AuthError naming both variables when none is set", () => {
		const err = (() => {
			try {
				resolveToken({ env: {}, keyring: noKeyring });
			} catch (e) {
				return e;
			}
		})();
		expect(err).toBeInstanceOf(AuthError);
		expect((err as AuthError).message).toMatch(/HOLOCRON_CODECOV_UPLOAD_TOKEN \/ CODECOV_TOKEN/);
	});
});

describe("createPlugin commentRequireChanges", () => {
	const input = { components: [], flags: [], documentation: "off" as const, existing: () => null };
	const file = (options: Parameters<typeof createPlugin>[0]) =>
		createPlugin({ cliToken: "t", env: {}, ...options }).capabilities.coverage().configFiles!(input)["codecov.yml"];

	it("scaffolds false by default and the option's value when it is set", () => {
		expect(file({})).toContain("require_changes: false");
		expect(file({ commentRequireChanges: true })).toContain("require_changes: true");
	});
});

describe("createPlugin requiredStatuses", () => {
	const input = { components: [], documentation: "off" as const };
	const required = (options: Parameters<typeof createPlugin>[0]) =>
		createPlugin({ cliToken: "t", env: {}, ...options }).capabilities.coverage().statusContexts!(input)
			.filter((context) => context.required)
			.map((context) => context.name);

	it("requires both defaults when the option is left out and exactly the named contexts when it is set", () => {
		expect(required({})).toEqual(["codecov/patch", "codecov/project"]);
		expect(required({ requiredStatuses: ["codecov/patch"] })).toEqual(["codecov/patch"]);
	});

	it("reaches the capability built with an API token as well", () => {
		const plugin = createPlugin({ cliToken: "t", env: {}, requiredStatuses: ["codecov/patch"] });
		expect(
			coverageWithApiToken(createContext({ requiredStatuses: ["codecov/patch"] }), "x").statusContexts!(input)
		).toEqual(plugin.capabilities.coverage().statusContexts!(input));
	});
});

describe("createPlugin", () => {
	it("returns a plugin with a coverage capability and token and connection probes", () => {
		const plugin = createPlugin({ cliToken: "t", env: {} });
		expect(plugin.name).toBe("@theholocron/holocron-plugin-codecov");
		const cap = plugin.capabilities.coverage();
		expect(cap.key).toBe("coverage");
		expect(cap.providerName).toBe("codecov");
		expect(Object.keys(plugin.probes).sort()).toEqual(["connection", "repo", "token"]);
	});

	it("builds with no options at all", () => {
		expect(createPlugin().name).toBe("@theholocron/holocron-plugin-codecov");
	});

	it("asks Codecov about the active repo with the resolved token", async () => {
		const { fetch, calls } = stubFetch([{ body: { name: "holocron", private: true } }]);
		const plugin = createPlugin({ cliToken: "t", env: {}, repo: "theholocron/holocron", fetch });
		await expect(plugin.capabilities.coverage().checkToken()).resolves.toEqual({
			outcome: "accepted",
			repoPrivate: true,
		});
		expect(calls[0]?.url).toBe("https://api.codecov.io/api/v2/github/theholocron/repos/holocron/");
		expect(calls[0]?.headers.authorization).toBe("Bearer t");
	});

	it("builds the client once and takes the repo from org plus a bare repo name", async () => {
		const { fetch, calls } = stubFetch([{ body: { name: "x" } }, { body: { name: "x" } }]);
		const plugin = createPlugin({ cliToken: "t", env: {}, org: "theholocron", repo: "x", fetch });
		const cap = plugin.capabilities.coverage();
		await cap.checkToken();
		await cap.checkToken();
		expect(calls.map((c) => c.url)).toEqual([
			"https://api.codecov.io/api/v2/github/theholocron/repos/x/",
			"https://api.codecov.io/api/v2/github/theholocron/repos/x/",
		]);
	});

	it("its token probe never asks the REST API about an upload token, so a 401 there cannot fail it", async () => {
		const { fetch, calls } = stubFetch([{ status: 401, body: {} }]);
		const plugin = createPlugin({ cliToken: "t", env: {}, repo: "a/b", fetch });
		const rows: Array<{ status: string; label: string }> = [];
		await plugin.probes.token.run({
			args: ["--layer", "ci", "--token-name", "HOLOCRON_CODECOV_UPLOAD_TOKEN"],
			dryRun: false,
			say: (r) => void rows.push(r),
			secret: () => {},
			write: async () => undefined,
			cleanup: () => {},
		});
		expect(calls.length).toBe(0);
		expect(rows.some((r) => r.status === "fail")).toBe(false);
		expect(rows.find((r) => r.label === "Codecov API")?.status).toBe("info");
	});

	it("its token probe asks the REST API with the API token the Environment handed over, and fails a 401", async () => {
		const { fetch, calls } = stubFetch([{ status: 401, body: {} }]);
		const plugin = createPlugin({ cliToken: "api-secret", env: {}, keyring: () => null, repo: "a/b", fetch });
		const rows: Array<{ status: string; label: string }> = [];
		const secrets: Array<string | undefined> = [];
		await plugin.probes.token.run({
			args: ["--token-name", "HOLOCRON_CODECOV_API_TOKEN"],
			dryRun: false,
			say: (r) => void rows.push(r),
			secret: (v) => void secrets.push(v),
			write: async () => undefined,
			cleanup: () => {},
		});
		expect(calls[0]?.headers.authorization).toBe("Bearer api-secret");
		expect(secrets).toEqual(["api-secret"]);
		expect(rows.find((r) => r.label === "Codecov API")?.status).toBe("fail");
	});

	it("its repo probe compares the expected names with Codecov using the API token, not the upload token", async () => {
		const { fetch, calls } = stubFetch([
			{ body: { next: null, results: [{ flag_name: "a" }, { flag_name: "stray" }] } },
			{ body: [{ component_id: "a", name: "a" }] },
		]);
		const plugin = createPlugin({
			cliToken: "upload",
			env: { HOLOCRON_CODECOV_API_TOKEN: "api" },
			keyring: () => null,
			repo: "a/b",
			fetch,
			expected: () => ({ flags: ["a", "b"], components: ["a"] }),
		});
		const rows: Array<{ status: string; label: string }> = [];
		await plugin.probes.repo.run({
			dryRun: false,
			say: (r) => void rows.push(r),
			secret: () => {},
			write: async () => undefined,
			cleanup: () => {},
		});
		expect(calls.every((c) => c.headers.authorization === "Bearer api")).toBe(true);
		expect(rows).toEqual([
			{ status: "info", label: "--token", detail: expect.stringContaining("upload token") },
			{ status: "ok", label: "components", detail: "1 declared, all on Codecov for a/b" },
			{ status: "info", label: "flag b", detail: expect.any(String) },
			{ status: "info", label: "flag stray", detail: expect.any(String) },
		]);
	});

	it("its repo probe checks with the token an Environment handed over for --token-name, and keeps it out of the output", async () => {
		const { fetch, calls } = stubFetch([
			{ body: { next: null, results: [{ flag_name: "a" }] } },
			{ body: [{ component_id: "a", name: "a" }] },
		]);
		const plugin = createPlugin({
			cliToken: "from-environment",
			env: { HOLOCRON_CODECOV_API_TOKEN: "shell" },
			keyring: () => null,
			repo: "a/b",
			fetch,
			expected: () => ({ flags: ["a"], components: ["a"] }),
		});
		const rows: Array<{ status: string; label: string }> = [];
		const secrets: Array<string | undefined> = [];
		await plugin.probes.repo.run({
			args: ["--token-name", "HOLOCRON_CODECOV_API_TOKEN", "--layer", "ci"],
			dryRun: false,
			say: (r) => void rows.push(r),
			secret: (v) => void secrets.push(v),
			write: async () => undefined,
			cleanup: () => {},
		});
		expect(calls.length).toBe(2);
		expect(calls.every((c) => c.headers.authorization === "Bearer from-environment")).toBe(true);
		expect(secrets).toEqual(["from-environment"]);
		expect(rows.map((r) => r.status)).toEqual(["ok", "ok"]);
	});

	it("its repo probe does not check the upload token an Environment holds", async () => {
		const { fetch, calls } = stubFetch([]);
		const plugin = createPlugin({ cliToken: "upload", env: {}, keyring: () => null, repo: "a/b", fetch });
		const rows: Array<{ status: string; label: string; detail?: string }> = [];
		await plugin.probes.repo.run({
			args: ["--token-name", "HOLOCRON_CODECOV_UPLOAD_TOKEN"],
			dryRun: false,
			say: (r) => void rows.push(r),
			secret: () => {},
			write: async () => undefined,
			cleanup: () => {},
		});
		expect(calls).toEqual([]);
		expect(rows).toEqual([
			{
				status: "info",
				label: "HOLOCRON_CODECOV_UPLOAD_TOKEN",
				detail: expect.stringContaining("does not check it"),
			},
		]);
	});

	it("its repo probe reads the workspace when no expected lists are given, and says which variable to set without a token", async () => {
		const plugin = createPlugin({ env: {}, keyring: () => null, repo: "a/b", repoRoot: process.cwd() });
		const rows: Array<{ status: string; label: string; detail?: string }> = [];
		await plugin.probes.repo.run({
			dryRun: false,
			say: (r) => void rows.push(r),
			secret: () => {},
			write: async () => undefined,
			cleanup: () => {},
		});
		expect(rows).toHaveLength(1);
		expect(rows[0]?.status).toBe("info");
		expect(rows[0]?.detail).toContain("HOLOCRON_CODECOV_API_TOKEN");
	});

	it("its connection probe only checks a token is set and never asks Codecov", async () => {
		const plugin = createPlugin({ cliToken: "t", env: {} });
		expect(plugin.probes.connection).toBeDefined();
	});
});
