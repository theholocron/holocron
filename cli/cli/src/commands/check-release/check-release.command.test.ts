import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const loadConfig = vi.hoisted(() => vi.fn());
const tokenContext = vi.hoisted(() => vi.fn());
const runCheckRelease = vi.hoisted(() => vi.fn());
vi.mock("../../config/index.js", () => ({ loadConfig }));
vi.mock("./run-check-release/index.js", () => ({ runCheckRelease }));
vi.mock("../token-context/index.js", () => ({ tokenContext }));
vi.mock("../apply-resolved-config/index.js", () => ({ applyResolvedConfig: vi.fn() }));

import { checkCommand } from "../check/check.command.js";
import { runCommand } from "../run-command.testing.js";

const go = (...args: string[]) => runCommand(checkCommand, ["check", "release", ...args]);

beforeEach(() => {
	vi.clearAllMocks();
	loadConfig.mockResolvedValue({ resolved: {}, filepath: "/x" });
	tokenContext.mockReturnValue({ cliToken: "t" });
	runCheckRelease.mockResolvedValue({ status: "ok" });
});
afterEach(() => void (process.exitCode = undefined));

describe("check release", () => {
	it("runs the check with the loaded config, the context and no options by default", async () => {
		await go();
		expect(runCheckRelease).toHaveBeenCalledWith({
			loaded: { resolved: {}, filepath: "/x" },
			context: { repoRoot: "/repo", dryRun: false, cliToken: "t" },
		});
		expect(process.exitCode).toBeUndefined();
	});

	it("passes every option through", async () => {
		await go(
			"--branch",
			"alpha",
			"--watch",
			"--timeout",
			"5",
			"--interval",
			"10",
			"--fetch",
			"--json",
			"--commits"
		);
		expect(runCheckRelease.mock.calls[0]![0]).toMatchObject({
			branch: "alpha",
			watch: true,
			timeoutMinutes: 5,
			intervalSeconds: 10,
			fetch: true,
			json: true,
			commits: true,
		});
	});

	it("exits non-zero when a line failed", async () => {
		runCheckRelease.mockResolvedValue({ status: "fail" });
		await go();
		expect(process.exitCode).toBe(1);
	});

	it("does nothing when the tokens cannot be read", async () => {
		tokenContext.mockReturnValue(null);
		await go();
		expect(runCheckRelease).not.toHaveBeenCalled();
	});
});
