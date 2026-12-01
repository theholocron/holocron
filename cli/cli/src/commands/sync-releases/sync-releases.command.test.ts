import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const loadConfig = vi.hoisted(() => vi.fn());
const tokenContext = vi.hoisted(() => vi.fn());
const runSyncReleases = vi.hoisted(() => vi.fn());
vi.mock("../../config/index.js", async (importActual) => ({
	...(await importActual<typeof import("../../config/index.js")>()),
	loadConfig,
}));
vi.mock("./run-sync-releases/index.js", () => ({ runSyncReleases }));
vi.mock("../token-context/index.js", () => ({ tokenContext }));
vi.mock("../apply-resolved-config/index.js", () => ({ applyResolvedConfig: vi.fn() }));
vi.mock("../resolve-org/index.js", () => ({ resolveOrg: (_a: unknown, c: { org?: string }) => c.org }));

import { runCommand } from "../run-command.testing.js";
import { syncCommand } from "../sync/sync.command.js";

const go = (...args: string[]) => runCommand(syncCommand, ["sync", "releases", ...args]);

beforeEach(() => {
	vi.clearAllMocks();
	loadConfig.mockResolvedValue({ resolved: { org: "acme" }, filepath: "/x" });
	tokenContext.mockReturnValue({ cliToken: "t" });
	runSyncReleases.mockResolvedValue({ status: "ok" });
});
afterEach(() => void (process.exitCode = undefined));

describe("sync releases", () => {
	it("passes the commits, the tag, the channel and --yes", async () => {
		await go("--from", "aaa", "--to", "bbb", "--tag", "v1.0.0", "--yes");
		expect(runSyncReleases).toHaveBeenCalledWith(
			expect.objectContaining({
				from: "aaa",
				to: "bbb",
				tag: "v1.0.0",
				channel: "releases",
				yes: true,
				context: expect.objectContaining({ repoRoot: "/repo", org: "acme" }),
			})
		);
	});

	it("leaves out an empty --from and defaults --to to HEAD", async () => {
		await go("--from=");
		const call = runSyncReleases.mock.calls.at(-1)?.[0] as Record<string, unknown>;
		expect(call).not.toHaveProperty("from");
		expect(call.to).toBe("HEAD");
	});

	it("passes --provider, and leaves out an empty --channel", async () => {
		await go("--provider", "discord", "--channel=");
		const call = runSyncReleases.mock.calls.at(-1)?.[0] as Record<string, unknown>;
		expect(call.provider).toBe("discord");
		expect(call).not.toHaveProperty("channel");
	});

	it("defaults --to to HEAD when it is given empty", async () => {
		await go("--to=");
		expect((runSyncReleases.mock.calls.at(-1)?.[0] as Record<string, unknown>).to).toBe("HEAD");
	});

	it("does nothing when there is no token context", async () => {
		tokenContext.mockReturnValue(undefined);
		await go();
		expect(runSyncReleases).not.toHaveBeenCalled();
	});

	it("exits 1 when the run fails", async () => {
		runSyncReleases.mockResolvedValue({ status: "fail" });
		await go();
		expect(process.exitCode).toBe(1);
	});
});
