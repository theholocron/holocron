import { describe, expect, it, vi } from "vitest";

const launchMenu = vi.hoisted(() => vi.fn(async () => {}));
const runCleanupEmbeds = vi.hoisted(() => vi.fn(async (_input: Record<string, unknown>) => ({ status: "ok" })));
const runCleanupBranches = vi.hoisted(() => vi.fn(async () => ({ status: "ok" })));
vi.mock("../../interactive-menu/index.js", async (importActual) => ({
	...(await importActual<typeof import("../../interactive-menu/index.js")>()),
	launchMenu,
}));
vi.mock("../repo-cleanup-branches/index.js", () => ({ runCleanupBranches }));
vi.mock("../cleanup-embeds/index.js", () => ({ runCleanupEmbeds }));
vi.mock("../../config/index.js", () => ({ loadConfig: vi.fn(async () => ({ resolved: {}, filepath: "/x" })) }));
const tokenContext = vi.hoisted(() => vi.fn((): { cliToken: string } | undefined => ({ cliToken: "t" })));
vi.mock("../token-context/index.js", () => ({ tokenContext }));
vi.mock("../apply-resolved-config/index.js", () => ({
	applyResolvedConfig: vi.fn(),
}));
vi.mock("../resolve-org/index.js", () => ({
	resolveOrg: () => "acme",
}));

import { runCommand } from "../run-command.testing.js";
import { cleanupCommand } from "./cleanup.command.js";

describe("cleanup", () => {
	it("nests `branches` under it", async () => {
		await runCommand(cleanupCommand, ["cleanup", "branches", "--dry-run"]);
		expect(runCleanupBranches).toHaveBeenCalledTimes(1);
	});

	it("nests `embeds` under it, with the channels, the limit and --yes", async () => {
		await runCommand(cleanupCommand, [
			"cleanup",
			"embeds",
			"--channel=alerts",
			"-c",
			"#sync",
			"--limit",
			"50",
			"--yes",
			"--dry-run",
		]);
		expect(runCleanupEmbeds).toHaveBeenLastCalledWith(
			expect.objectContaining({ channels: ["alerts", "#sync"], limit: 50, yes: true })
		);
		expect(runCleanupEmbeds.mock.calls.at(-1)).toMatchObject([{ context: { dryRun: true } }]);
	});

	it("takes `--channel` more than once, and `-c` keeps a following flag a flag", async () => {
		await runCommand(cleanupCommand, ["cleanup", "embeds", "--channel=#a", "--channel", "b"]);
		expect(runCleanupEmbeds.mock.calls.at(-1)![0].channels).toEqual(["#a", "b"]);
		await runCommand(cleanupCommand, ["cleanup", "embeds", "-c", "sync", "--yes"]);
		expect(runCleanupEmbeds.mock.calls.at(-1)![0]).toMatchObject({ channels: ["sync"], yes: true });
	});

	it("refuses a positional word, naming --channel, and runs nothing", async () => {
		runCleanupEmbeds.mockClear();
		await expect(runCommand(cleanupCommand, ["cleanup", "embeds", "sync"])).rejects.toThrow(/--channel sync/);
		expect(runCleanupEmbeds).not.toHaveBeenCalled();
	});

	it("runs `embeds` on the default channels with the default limit, and exits 1 when it fails", async () => {
		runCleanupEmbeds.mockResolvedValueOnce({ status: "fail" });
		const before = process.exitCode;
		await runCommand(cleanupCommand, ["cleanup", "embeds"]);
		const input = runCleanupEmbeds.mock.calls.at(-1)![0];
		expect(input.channels).toBeUndefined();
		expect(input.limit).toBe(200);
		expect(process.exitCode).toBe(1);
		process.exitCode = before;
	});

	it("passes --provider on when one is named, and nothing when it is not", async () => {
		await runCommand(cleanupCommand, ["cleanup", "embeds", "--provider", "discord"]);
		expect(runCleanupEmbeds.mock.calls.at(-1)![0]).toMatchObject({ provider: "discord" });
		await runCommand(cleanupCommand, ["cleanup", "embeds"]);
		expect(runCleanupEmbeds.mock.calls.at(-1)![0]).not.toHaveProperty("provider");
	});

	it("does nothing for `embeds` when the tokens cannot be read", async () => {
		runCleanupEmbeds.mockClear();
		tokenContext.mockReturnValueOnce(undefined);
		await runCommand(cleanupCommand, ["cleanup", "embeds"]);
		expect(runCleanupEmbeds).not.toHaveBeenCalled();
	});

	it("opens the menu at the group when it is bare", async () => {
		runCleanupBranches.mockClear();
		await runCommand(cleanupCommand, ["cleanup"]);
		expect(runCleanupBranches).not.toHaveBeenCalled();
		expect(launchMenu).toHaveBeenLastCalledWith(
			expect.anything(),
			expect.anything(),
			expect.objectContaining({
				pickMessage: "cleanup — choose a subcommand:",
				startPath: ["cleanup"],
			})
		);
	});
});
