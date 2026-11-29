import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const loadConfig = vi.hoisted(() => vi.fn());
const tokenContext = vi.hoisted(() => vi.fn());
const runApiTokenNew = vi.hoisted(() => vi.fn());
const confirm = vi.hoisted(() => vi.fn());
vi.mock("../../config/index.js", async (importActual) => ({
	...(await importActual<typeof import("../../config/index.js")>()),
	loadConfig,
}));
vi.mock("./index.js", () => ({ runApiTokenNew }));
vi.mock("@inquirer/prompts", () => ({ confirm }));
vi.mock("../token-context/index.js", () => ({ tokenContext }));
vi.mock("../apply-resolved-config/index.js", () => ({ applyResolvedConfig: vi.fn() }));
vi.mock("../resolve-org/index.js", () => ({ resolveOrg: (_a: unknown, c: { org?: string }) => c.org }));

import { runCommand } from "../run-command.testing.js";
import { apiTokenNewCommand } from "./api-token-new.command.js";
import { apiTokenNewEntry } from "./api-token-new.entry.js";

const go = (...args: string[]) => runCommand(apiTokenNewCommand, ["api-token", ...args]);
const isTTY = process.stdin.isTTY;

beforeEach(() => {
	vi.clearAllMocks();
	loadConfig.mockResolvedValue({ resolved: { org: "acme" }, filepath: "/x" });
	tokenContext.mockReturnValue({ cliToken: "t" });
	runApiTokenNew.mockResolvedValue({ status: "ok", rows: [] });
	process.stdin.isTTY = false;
});
afterEach(() => {
	process.exitCode = undefined;
	process.stdin.isTTY = isTTY;
});

describe("new api-token", () => {
	it("passes the provider and layer, and nothing else when no other flag is used", async () => {
		await go("cloudflare", "--env", "ci");
		const input = runApiTokenNew.mock.calls[0]![0];
		expect(input).toMatchObject({ provider: "cloudflare", layer: "ci", yes: false });
		for (const key of ["name", "expiresInDays", "confirm"]) expect(input).not.toHaveProperty(key);
	});

	it("passes --name, --expires-in and --yes", async () => {
		await go("vercel", "--env", "dev", "--name", "my-token", "--expires-in", "30", "--yes");
		expect(runApiTokenNew.mock.calls[0]![0]).toMatchObject({ name: "my-token", expiresInDays: 30, yes: true });
	});

	it("offers a question only on a terminal, and asks with a default of no", async () => {
		process.stdin.isTTY = true;
		confirm.mockResolvedValue(true);
		await go("cloudflare", "--env", "ci");
		const input = runApiTokenNew.mock.calls[0]![0];
		expect(await input.confirm("Make it?")).toBe(true);
		expect(confirm).toHaveBeenCalledWith({ message: "Make it?", default: false });
	});

	it("exits non-zero when the run fails, and does nothing when the token flags are unusable", async () => {
		runApiTokenNew.mockResolvedValueOnce({ status: "fail", rows: [] });
		await go("cloudflare", "--env", "ci");
		expect(process.exitCode).toBe(1);
		runApiTokenNew.mockClear();
		tokenContext.mockReturnValue(undefined);
		await go("cloudflare", "--env", "ci");
		expect(runApiTokenNew).not.toHaveBeenCalled();
	});

	it("has a menu entry that asks for the layer and skips --yes", () => {
		expect(apiTokenNewEntry.name).toBe("new api-token");
		expect(apiTokenNewEntry.options?.map((o) => o.key)).toEqual(["env", "name", "expires-in"]);
		expect(apiTokenNewEntry.skipOptions).toEqual(["yes"]);
	});
});
