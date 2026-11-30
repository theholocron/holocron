import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const loadConfig = vi.hoisted(() => vi.fn());
const runProvider = vi.hoisted(() => vi.fn());
const tokenContext = vi.hoisted(() => vi.fn());
vi.mock("../../config/index.js", () => ({ loadConfig }));
vi.mock("./provider.js", () => ({ runProvider }));
const readWithOptions = vi.hoisted(() => vi.fn());
vi.mock("./read-with-options/index.js", () => ({ readWithOptions }));
vi.mock("../token-context/index.js", () => ({ tokenContext }));
vi.mock("../apply-resolved-config/index.js", () => ({ applyResolvedConfig: vi.fn() }));
vi.mock("../resolve-org/index.js", () => ({
	resolveOrg: (_argv: unknown, config: { org?: string }) => config.org,
}));

import yargs from "yargs";

import { providerCommand } from "./provider.command.js";

const argv = (over: Record<string, unknown> = {}) =>
	({ cwd: "/repo", dryRun: false, yes: false, token: undefined, ...over }) as never;
const run = (over?: Record<string, unknown>) => (providerCommand.handler as (a: never) => Promise<void>)(argv(over));

beforeEach(() => {
	vi.clearAllMocks();
	loadConfig.mockResolvedValue({ resolved: { org: "acme" } });
	tokenContext.mockReturnValue({ cliToken: "t" });
	runProvider.mockResolvedValue({ status: "ok", rows: [] });
	readWithOptions.mockResolvedValue(undefined);
});
afterEach(() => {
	process.exitCode = undefined;
});

describe("provider command", () => {
	it("is `provider [provider] [action] [id]`", () => {
		expect(providerCommand.command).toBe("provider [provider] [action] [id]");
	});

	it("reads the provider and action as positionals, and --yes", async () => {
		await yargs(["provider", "linear", "setup", "--yes", "--cwd", "/repo"])
			.option("cwd", { type: "string" })
			.option("dry-run", { type: "boolean", default: false })
			.command(providerCommand as never)
			.parseAsync();
		expect(runProvider.mock.calls[0]![0]).toMatchObject({ provider: "linear", action: "setup", yes: true });
	});

	it("stops without loading anything when --token cannot be parsed", async () => {
		tokenContext.mockReturnValue(null);
		await run();
		expect(loadConfig).not.toHaveBeenCalled();
		expect(runProvider).not.toHaveBeenCalled();
	});

	it("passes the tokens, the org and --dry-run on", async () => {
		await run({ provider: "linear", action: "doctor", dryRun: true });
		expect(runProvider.mock.calls[0]![0]).toMatchObject({
			provider: "linear",
			action: "doctor",
			yes: false,
			context: { repoRoot: "/repo", dryRun: true, cliToken: "t", org: "acme" },
		});
		expect(process.exitCode).toBeUndefined();
	});

	it("reads --with (repeatable) against the working directory and passes the options on", async () => {
		readWithOptions.mockResolvedValue({ team: "ENG" });
		await yargs([
			"provider",
			"linear",
			"doctor",
			"--with",
			"linear-trial.json",
			"--with",
			"team=ENG",
			"--cwd",
			"/repo",
		])
			.option("cwd", { type: "string" })
			.option("dry-run", { type: "boolean", default: false })
			.command(providerCommand as never)
			.parseAsync();
		expect(readWithOptions).toHaveBeenCalledWith(["linear-trial.json", "team=ENG"], "/repo");
		expect(runProvider.mock.calls[0]![0]).toMatchObject({ provider: "linear", options: { team: "ENG" } });
	});

	it("does not read the config when --with is wrong", async () => {
		readWithOptions.mockRejectedValue(new Error("--with nope.json: is not a file"));
		await expect(run({ with: ["nope.json"] })).rejects.toThrow("--with nope.json");
		expect(loadConfig).not.toHaveBeenCalled();
	});

	it("leaves out a provider and action it was not given, and exits 1 on a failure", async () => {
		runProvider.mockResolvedValue({ status: "fail", rows: [] });
		await run();
		const input = runProvider.mock.calls[0]![0];
		expect("provider" in input).toBe(false);
		expect("action" in input).toBe(false);
		expect("options" in input).toBe(false);
		expect(process.exitCode).toBe(1);
	});

	it("passes --env, --name and --expires-in for the token action, and leaves them out otherwise", async () => {
		await yargs([
			"provider",
			"cloudflare",
			"token",
			"--env",
			"ci",
			"--name",
			"n",
			"--expires-in",
			"30",
			"--cwd",
			"/repo",
		])
			.option("cwd", { type: "string" })
			.option("dry-run", { type: "boolean", default: false })
			.command(providerCommand as never)
			.parseAsync();
		expect(runProvider.mock.calls[0]![0]).toMatchObject({
			provider: "cloudflare",
			action: "token",
			env: "ci",
			name: "n",
			expiresInDays: 30,
		});
		await run();
		const plain = runProvider.mock.calls[1]![0];
		expect(["env", "name", "expiresInDays"].some((k) => k in plain)).toBe(false);
	});

	it("passes the token id as the third positional for revoke", async () => {
		await yargs(["provider", "cloudflare", "revoke", "tok-9", "--yes", "--cwd", "/repo"])
			.option("cwd", { type: "string" })
			.option("dry-run", { type: "boolean", default: false })
			.command(providerCommand as never)
			.parseAsync();
		expect(runProvider.mock.calls.at(-1)![0]).toMatchObject({
			provider: "cloudflare",
			action: "revoke",
			tokenId: "tok-9",
			yes: true,
		});
		await run();
		expect("tokenId" in runProvider.mock.calls.at(-1)![0]).toBe(false);
	});
});
