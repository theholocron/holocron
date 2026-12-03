import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const loadConfig = vi.hoisted(() => vi.fn());
const tokenContext = vi.hoisted(() => vi.fn());
const runCouncilSetup = vi.hoisted(() => vi.fn());
vi.mock("../../config/index.js", async (importActual) => ({
	...(await importActual<typeof import("../../config/index.js")>()),
	loadConfig,
}));
vi.mock("./run-council-setup/run-council-setup.js", () => ({ runCouncilSetup }));
vi.mock("../token-context/index.js", () => ({ tokenContext }));
vi.mock("../apply-resolved-config/index.js", () => ({ applyResolvedConfig: vi.fn() }));
vi.mock("../resolve-org/index.js", () => ({ resolveOrg: (_a: unknown, c: { org?: string }) => c.org }));
vi.mock("@theholocron/fs-utils", () => ({ findRootSync: () => "/ws" }));

import { runCommand } from "../run-command.testing.js";
import { setupCommand } from "../setup/setup.command.js";
import { councilSetupEntry } from "./council-setup.entry.js";

const go = (...args: string[]) => runCommand(setupCommand, ["setup", "council", ...args]);

beforeEach(() => {
	vi.clearAllMocks();
	loadConfig.mockResolvedValue({ resolved: { org: "acme" }, filepath: "/x" });
	tokenContext.mockReturnValue({ cliToken: "t" });
	runCouncilSetup.mockResolvedValue({ status: "ok", rows: [] });
});
afterEach(() => void (process.exitCode = undefined));

describe("setup council", () => {
	it("passes the vault, --yes, the Council folder of the workspace and the context", async () => {
		await go("--vault", "~/Vault", "--yes");
		expect(runCouncilSetup).toHaveBeenCalledWith(
			expect.objectContaining({
				vault: "~/Vault",
				yes: true,
				councilDir: "/ws/apps/council",
				context: expect.objectContaining({ repoRoot: "/repo", cliToken: "t", org: "acme" }),
			})
		);
	});

	it("leaves vault and yes out, and passes dry-run", async () => {
		await go("--dry-run");
		const input = runCouncilSetup.mock.calls[0]![0];
		expect(input).not.toHaveProperty("vault");
		expect(input).not.toHaveProperty("yes");
		expect(input.context.dryRun).toBe(true);
	});

	it("does nothing without tokens, and sets a failing exit code", async () => {
		tokenContext.mockReturnValueOnce(undefined);
		await go();
		expect(runCouncilSetup).not.toHaveBeenCalled();
		runCouncilSetup.mockResolvedValueOnce({ status: "fail", rows: [] });
		await go();
		expect(process.exitCode).toBe(1);
	});

	it("is a menu entry that offers the vault and supports a dry run", () => {
		expect(councilSetupEntry).toMatchObject({ name: "setup council", supportsDryRun: true });
		expect(councilSetupEntry.options?.[0]).toMatchObject({ key: "vault", flag: "--vault" });
	});
});
