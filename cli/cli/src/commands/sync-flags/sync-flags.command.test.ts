import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const loadConfig = vi.hoisted(() => vi.fn());
const runSyncFlags = vi.hoisted(() => vi.fn());
const tokenContext = vi.hoisted(() => vi.fn());
vi.mock("../../config/index.js", () => ({ loadConfig }));
vi.mock("./run-sync-flags/index.js", () => ({ runSyncFlags }));
vi.mock("../token-context/index.js", () => ({ tokenContext }));
vi.mock("../apply-resolved-config/index.js", () => ({ applyResolvedConfig: vi.fn() }));
vi.mock("../resolve-org/index.js", () => ({ resolveOrg: (_a: unknown, c: { org?: string }) => c.org }));

import { syncFlagsCommand } from "./sync-flags.command.js";

const run = (argv: Record<string, unknown> = {}) =>
	(syncFlagsCommand.handler as (a: never) => Promise<void>)({ cwd: "/repo", dryRun: false, ...argv } as never);

beforeEach(() => {
	vi.clearAllMocks();
	loadConfig.mockResolvedValue({ resolved: { org: "acme" }, filepath: "/x" });
	tokenContext.mockReturnValue({});
	runSyncFlags.mockResolvedValue({ status: "ok" });
});
afterEach(() => void (process.exitCode = undefined));

describe("sync flags command", () => {
	it("runs with the loaded config, the dry-run flag and the resolved org", async () => {
		await run({ dryRun: true });
		expect(runSyncFlags.mock.calls[0]![0]).toMatchObject({
			loaded: { resolved: { org: "acme" } },
			context: { repoRoot: "/repo", dryRun: true, org: "acme" },
		});
	});

	it("does nothing when the tokens cannot be parsed", async () => {
		tokenContext.mockReturnValue(undefined);
		await run();
		expect(runSyncFlags).not.toHaveBeenCalled();
	});

	it("exits 1 on a failure, but not otherwise", async () => {
		await run();
		expect(process.exitCode).toBeUndefined();
		runSyncFlags.mockResolvedValue({ status: "fail" });
		await run();
		expect(process.exitCode).toBe(1);
	});
});
