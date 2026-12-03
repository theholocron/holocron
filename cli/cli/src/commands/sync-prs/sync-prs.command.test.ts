import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const loadConfig = vi.hoisted(() => vi.fn());
const tokenContext = vi.hoisted(() => vi.fn());
const runSyncPrs = vi.hoisted(() => vi.fn());
vi.mock("../../config/index.js", async (importActual) => ({
	...(await importActual<typeof import("../../config/index.js")>()),
	loadConfig,
}));
vi.mock("./run-sync-prs/index.js", () => ({ runSyncPrs }));
vi.mock("../token-context/index.js", () => ({ tokenContext }));
vi.mock("../apply-resolved-config/index.js", () => ({ applyResolvedConfig: vi.fn() }));
vi.mock("../resolve-org/index.js", () => ({ resolveOrg: (_a: unknown, c: { org?: string }) => c.org }));

import { runCommand } from "../run-command.testing.js";
import { syncCommand } from "../sync/sync.command.js";

const go = (...args: string[]) => runCommand(syncCommand, ["sync", "prs", ...args]);

beforeEach(() => {
	vi.clearAllMocks();
	loadConfig.mockResolvedValue({ resolved: { org: "acme" }, filepath: "/x" });
	tokenContext.mockReturnValue({ cliToken: "t" });
	runSyncPrs.mockResolvedValue({ status: "ok" });
});
afterEach(() => void (process.exitCode = undefined));

describe("sync prs", () => {
	it("passes the config, the context, --yes and --provider", async () => {
		await go("--yes", "--provider", "discord");
		expect(runSyncPrs).toHaveBeenCalledWith(
			expect.objectContaining({
				yes: true,
				provider: "discord",
				context: expect.objectContaining({ repoRoot: "/repo", cliToken: "t", org: "acme" }),
			})
		);
	});

	it("leaves --yes and --provider out when they are not given", async () => {
		await go();
		const call = runSyncPrs.mock.calls.at(-1)?.[0] as Record<string, unknown>;
		expect(call).not.toHaveProperty("yes");
		expect(call).not.toHaveProperty("provider");
		expect(call).not.toHaveProperty("repos");
	});

	it("passes each --repo as the repositories to keep", async () => {
		await go("--repo", "acme/a", "--repo", "acme/b");
		expect(runSyncPrs).toHaveBeenCalledWith(expect.objectContaining({ repos: ["acme/a", "acme/b"] }));
	});

	it("exits 1 when the run fails and does nothing without tokens", async () => {
		runSyncPrs.mockResolvedValue({ status: "fail" });
		await go();
		expect(process.exitCode).toBe(1);
		tokenContext.mockReturnValue(undefined);
		runSyncPrs.mockClear();
		await go();
		expect(runSyncPrs).not.toHaveBeenCalled();
	});
});
