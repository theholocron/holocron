import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const loadConfig = vi.hoisted(() => vi.fn());
const tokenContext = vi.hoisted(() => vi.fn());
const runRotateTokens = vi.hoisted(() => vi.fn());
const asked = vi.hoisted(() => vi.fn(async () => true));
vi.mock("@inquirer/prompts", () => ({ confirm: asked }));
vi.mock("../../config/index.js", async (importActual) => ({
	...(await importActual<typeof import("../../config/index.js")>()),
	loadConfig,
}));
vi.mock("./rotate-tokens.js", () => ({ runRotateTokens }));
vi.mock("../token-context/index.js", () => ({ tokenContext }));
vi.mock("../apply-resolved-config/index.js", () => ({ applyResolvedConfig: vi.fn() }));
vi.mock("../resolve-org/index.js", () => ({ resolveOrg: (_a: unknown, c: { org?: string }) => c.org }));

import { rotateCommand } from "../rotate/rotate.command.js";
import { runCommand } from "../run-command.testing.js";
import { rotateTokensEntry } from "./rotate-tokens.entry.js";

const go = (...args: string[]) => runCommand(rotateCommand, ["rotate", "tokens", ...args]);
const input = () => runRotateTokens.mock.calls[0]![0];

beforeEach(() => {
	vi.clearAllMocks();
	loadConfig.mockResolvedValue({ resolved: { org: "acme" }, filepath: "/x" });
	tokenContext.mockReturnValue({ cliToken: "t" });
	runRotateTokens.mockResolvedValue({ status: "ok", rows: [] });
});
afterEach(() => void (process.exitCode = undefined));

describe("rotate tokens", () => {
	it("passes the context and only what was given", async () => {
		await go("--dry-run");
		expect(input()).toMatchObject({
			context: expect.objectContaining({ repoRoot: "/repo", dryRun: true, cliToken: "t", org: "acme" }),
			yes: false,
		});
		expect(input()).not.toHaveProperty("layers");
	});

	it("passes --env (repeatable) as the layers, and --yes", async () => {
		await go("--env", "ci", "--env", "prod", "--yes");
		expect(input()).toMatchObject({ layers: ["ci", "prod"], yes: true });
	});

	it("offers a question only on a terminal, and asks with a default of no", async () => {
		const was = process.stdin.isTTY;
		try {
			Object.defineProperty(process.stdin, "isTTY", { value: false, configurable: true });
			await go();
			expect(input()).not.toHaveProperty("confirm");
			runRotateTokens.mockClear();
			Object.defineProperty(process.stdin, "isTTY", { value: true, configurable: true });
			await go();
			await input().confirm("Replace 1 token?");
			expect(asked).toHaveBeenCalledWith({ message: "Replace 1 token?", default: false });
		} finally {
			Object.defineProperty(process.stdin, "isTTY", { value: was, configurable: true });
		}
	});

	it("exits non-zero when the run fails, and does nothing when the token flags are unusable", async () => {
		runRotateTokens.mockResolvedValueOnce({ status: "fail", rows: [] });
		await go();
		expect(process.exitCode).toBe(1);
		tokenContext.mockReturnValueOnce(undefined);
		runRotateTokens.mockClear();
		await go();
		expect(runRotateTokens).not.toHaveBeenCalled();
	});

	it("is in the interactive menu, with a dry run", () => {
		expect(rotateTokensEntry).toMatchObject({ name: "rotate tokens", supportsDryRun: true });
	});
});
