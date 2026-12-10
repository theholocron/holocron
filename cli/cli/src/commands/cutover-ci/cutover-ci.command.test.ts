import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const loadConfig = vi.hoisted(() => vi.fn());
const tokenContext = vi.hoisted(() => vi.fn());
const runCutoverCi = vi.hoisted(() => vi.fn());
vi.mock("../../config/index.js", async (importActual) => ({
	...(await importActual<typeof import("../../config/index.js")>()),
	loadConfig,
}));
vi.mock("./run-cutover-ci/index.js", () => ({ runCutoverCi }));
vi.mock("../token-context/index.js", () => ({ tokenContext }));
vi.mock("../apply-resolved-config/index.js", () => ({ applyResolvedConfig: vi.fn() }));
vi.mock("../resolve-org/index.js", () => ({ resolveOrg: (_a: unknown, c: { org?: string }) => c.org }));

import { cutoverCommand } from "../cutover/cutover.command.js";
import { runCommand } from "../run-command.testing.js";
import { cutoverCiEntry } from "./cutover-ci.entry.js";

const go = (...args: string[]) => runCommand(cutoverCommand, ["cutover", "ci", ...args]);

beforeEach(() => {
	vi.clearAllMocks();
	loadConfig.mockResolvedValue({ resolved: { org: "acme" }, filepath: "/x" });
	tokenContext.mockReturnValue({ cliToken: "t" });
	runCutoverCi.mockResolvedValue({ status: "ok", rows: [] });
});
afterEach(() => void (process.exitCode = undefined));

describe("cutover ci", () => {
	it("passes the context, --to and nothing that was not given", async () => {
		await go("--to", "circleci", "--dry-run");
		const input = runCutoverCi.mock.calls[0]![0];
		expect(input).toMatchObject({
			to: "circleci",
			context: expect.objectContaining({ repoRoot: "/repo", dryRun: true, cliToken: "t", org: "acme" }),
		});
		for (const key of ["from", "branch", "status", "yes"]) expect(input).not.toHaveProperty(key);
	});

	it("passes --from, --branch, --status and --yes", async () => {
		await go("--to", "circleci", "--from", "github", "--branch", "feat/x", "--status", "--yes");
		expect(runCutoverCi.mock.calls[0]![0]).toMatchObject({
			from: "github",
			branch: "feat/x",
			status: true,
			yes: true,
		});
	});

	it("needs --to", async () => {
		await expect(go()).rejects.toThrow();
		expect(runCutoverCi).not.toHaveBeenCalled();
	});

	it("exits non-zero when the run fails, and does nothing when the token flags are unusable", async () => {
		runCutoverCi.mockResolvedValueOnce({ status: "fail", rows: [] });
		await go("--to", "circleci");
		expect(process.exitCode).toBe(1);
		process.exitCode = undefined;
		tokenContext.mockReturnValueOnce(undefined);
		runCutoverCi.mockClear();
		await go("--to", "circleci");
		expect(runCutoverCi).not.toHaveBeenCalled();
	});

	it("starts nothing when the command line was already rejected, since yargs still runs the handler", async () => {
		process.exitCode = 1;
		await go("--to", "circleci", "--yes");
		expect(runCutoverCi).not.toHaveBeenCalled();
		expect(loadConfig).not.toHaveBeenCalled();
	});

	it("is in the menu, asking for --to, as a command that supports a dry run", () => {
		expect(cutoverCiEntry).toMatchObject({ name: "cutover ci", supportsDryRun: true });
		expect(cutoverCiEntry.options?.[0]).toMatchObject({ flag: "--to", required: true });
	});
});
