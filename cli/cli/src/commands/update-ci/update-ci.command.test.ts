import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const loadConfig = vi.hoisted(() => vi.fn());
const tokenContext = vi.hoisted(() => vi.fn());
const runUpdateCi = vi.hoisted(() => vi.fn());
vi.mock("../../config/index.js", async (importActual) => ({
	...(await importActual<typeof import("../../config/index.js")>()),
	loadConfig,
}));
vi.mock("./run-update-ci/index.js", () => ({ runUpdateCi }));
vi.mock("../token-context/index.js", () => ({ tokenContext }));
vi.mock("../apply-resolved-config/index.js", () => ({ applyResolvedConfig: vi.fn() }));
vi.mock("../resolve-org/index.js", () => ({ resolveOrg: (_a: unknown, c: { org?: string }) => c.org }));

import { runCommand } from "../run-command.testing.js";
import { updateCommand } from "../update/update.command.js";
import { updateCiEntry } from "./update-ci.entry.js";

const go = (...args: string[]) => runCommand(updateCommand, ["update", "ci", ...args]);

beforeEach(() => {
	vi.clearAllMocks();
	loadConfig.mockResolvedValue({ resolved: { org: "acme" }, filepath: "/x" });
	tokenContext.mockReturnValue({ cliToken: "t" });
	runUpdateCi.mockResolvedValue({ status: "ok", rows: [] });
});
afterEach(() => void (process.exitCode = undefined));

describe("update ci", () => {
	it("passes --backup with the context, circleci by default and nothing that was not given", async () => {
		await go("--backup", "on", "--dry-run");
		const input = runUpdateCi.mock.calls[0]![0];
		expect(input).toMatchObject({
			backup: "on",
			provider: "circleci",
			context: expect.objectContaining({ repoRoot: "/repo", dryRun: true, cliToken: "t", org: "acme" }),
		});
		for (const key of ["status", "yes"]) expect(input).not.toHaveProperty(key);
	});

	it("passes --status, --provider and --yes", async () => {
		await go("--status", "--provider", "other", "--yes");
		const input = runUpdateCi.mock.calls[0]![0];
		expect(input).toMatchObject({ status: true, provider: "other", yes: true });
		expect(input).not.toHaveProperty("backup");
	});

	it("takes only on or off", async () => {
		await expect(go("--backup", "maybe")).rejects.toThrow();
		expect(runUpdateCi).not.toHaveBeenCalled();
	});

	it("exits non-zero when the run fails, and does nothing when the token flags are unusable", async () => {
		runUpdateCi.mockResolvedValueOnce({ status: "fail", rows: [] });
		await go("--status");
		expect(process.exitCode).toBe(1);
		process.exitCode = undefined;
		tokenContext.mockReturnValueOnce(undefined);
		runUpdateCi.mockClear();
		await go("--status");
		expect(runUpdateCi).not.toHaveBeenCalled();
	});

	it("does nothing when the command line was already rejected, since yargs still runs the handler", async () => {
		process.exitCode = 1;
		await go("--backup", "on", "--yes");
		expect(runUpdateCi).not.toHaveBeenCalled();
		expect(loadConfig).not.toHaveBeenCalled();
	});

	it("is in the menu as a command that supports a dry run", () => {
		expect(updateCiEntry).toMatchObject({ name: "update ci", supportsDryRun: true });
		expect(updateCiEntry.options?.map((option) => option.key)).toEqual(["backup", "status"]);
	});
});
