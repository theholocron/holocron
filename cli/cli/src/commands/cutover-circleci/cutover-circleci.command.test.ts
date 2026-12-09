import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const loadConfig = vi.hoisted(() => vi.fn());
const tokenContext = vi.hoisted(() => vi.fn());
const runCutoverCircleci = vi.hoisted(() => vi.fn());
vi.mock("../../config/index.js", async (importActual) => ({
	...(await importActual<typeof import("../../config/index.js")>()),
	loadConfig,
}));
vi.mock("./run-cutover-circleci/index.js", () => ({ runCutoverCircleci }));
vi.mock("../token-context/index.js", () => ({ tokenContext }));
vi.mock("../apply-resolved-config/index.js", () => ({ applyResolvedConfig: vi.fn() }));
vi.mock("../resolve-org/index.js", () => ({ resolveOrg: (_a: unknown, c: { org?: string }) => c.org }));

import { cutoverCommand } from "../cutover/cutover.command.js";
import { runCommand } from "../run-command.testing.js";
import { cutoverCircleciEntry } from "./cutover-circleci.entry.js";

const go = (...args: string[]) => runCommand(cutoverCommand, ["cutover", "circleci", ...args]);

beforeEach(() => {
	vi.clearAllMocks();
	loadConfig.mockResolvedValue({ resolved: { org: "acme" }, filepath: "/x" });
	tokenContext.mockReturnValue({ cliToken: "t" });
	runCutoverCircleci.mockResolvedValue({ status: "ok", rows: [] });
});
afterEach(() => void (process.exitCode = undefined));

describe("cutover circleci", () => {
	it("passes the context and nothing that was not given", async () => {
		await go("--dry-run");
		const input = runCutoverCircleci.mock.calls[0]![0];
		expect(input).toMatchObject({
			context: expect.objectContaining({ repoRoot: "/repo", dryRun: true, cliToken: "t", org: "acme" }),
		});
		for (const key of ["branch", "status", "yes"]) expect(input).not.toHaveProperty(key);
	});

	it("passes --branch, --status and --yes", async () => {
		await go("--branch", "feat/x", "--status", "--yes");
		expect(runCutoverCircleci.mock.calls[0]![0]).toMatchObject({ branch: "feat/x", status: true, yes: true });
	});

	it("exits non-zero when the run fails, and does nothing when the token flags are unusable", async () => {
		runCutoverCircleci.mockResolvedValueOnce({ status: "fail", rows: [] });
		await go();
		expect(process.exitCode).toBe(1);
		tokenContext.mockReturnValueOnce(undefined);
		runCutoverCircleci.mockClear();
		await go();
		expect(runCutoverCircleci).not.toHaveBeenCalled();
	});

	it("is in the menu, as a command that supports a dry run", () => {
		expect(cutoverCircleciEntry).toMatchObject({ name: "cutover circleci", supportsDryRun: true });
	});
});
