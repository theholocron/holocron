import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const loadConfig = vi.hoisted(() => vi.fn());
const tokenContext = vi.hoisted(() => vi.fn());
const runSyncTemplates = vi.hoisted(() => vi.fn());
const readTemplatesToken = vi.hoisted(() => vi.fn());
vi.mock("../../config/index.js", async (importActual) => ({
	...(await importActual<typeof import("../../config/index.js")>()),
	loadConfig,
}));
vi.mock("./run-sync-templates/index.js", () => ({ runSyncTemplates }));
vi.mock("./read-templates-token/index.js", () => ({ readTemplatesToken }));
const resolveEnvironmentId = vi.hoisted(() => vi.fn());
vi.mock("../secrets-sync/resolve-environment-id/index.js", () => ({ resolveEnvironmentId }));
vi.mock("../../plugin/index.js", () => ({ PluginLoader: class {} }));
vi.mock("../token-context/index.js", () => ({ tokenContext }));
vi.mock("../apply-resolved-config/index.js", () => ({ applyResolvedConfig: vi.fn() }));
vi.mock("../resolve-org/index.js", () => ({ resolveOrg: (_a: unknown, c: { org?: string }) => c.org }));

import { runCommand } from "../run-command.testing.js";
import { syncCommand } from "../sync/sync.command.js";

const go = (...args: string[]) => runCommand(syncCommand, ["sync", "templates", ...args]);

beforeEach(() => {
	vi.clearAllMocks();
	loadConfig.mockResolvedValue({ resolved: { org: "acme" }, filepath: "/x" });
	tokenContext.mockReturnValue({ cliToken: "t" });
	runSyncTemplates.mockResolvedValue({ status: "ok", templates: [] });
	readTemplatesToken.mockResolvedValue({});
});
afterEach(() => void (process.exitCode = undefined));

describe("sync templates", () => {
	it("passes the org, the repo root and --yes", async () => {
		await go("--yes");
		expect(runSyncTemplates).toHaveBeenCalledWith(
			expect.objectContaining({ yes: true, context: expect.objectContaining({ repoRoot: "/repo", org: "acme" }) })
		);
	});

	it("publishes with the token read from the ci Environment, in place of --token", async () => {
		readTemplatesToken.mockResolvedValue({ token: "from-ci" });
		await go("--yes");
		const context = runSyncTemplates.mock.calls.at(-1)?.[0].context;
		expect(context.cliTokens).toEqual({ github: "from-ci" });
		expect(context).not.toHaveProperty("cliToken");
	});

	it("hands the reader the layer resolver and a loader over the config", async () => {
		readTemplatesToken.mockImplementation(
			async (input: { resolveEnvironment(l: "ci"): Promise<string>; makeLoader(): unknown }) => {
				await input.resolveEnvironment("ci");
				expect(input.makeLoader()).toBeDefined();
				return {};
			}
		);
		await go("--yes");
		expect(resolveEnvironmentId).toHaveBeenCalledWith("ci", { repoRoot: "/repo" });
	});

	it("keeps the --token values when the Environment gave none", async () => {
		readTemplatesToken.mockResolvedValue({ note: "no vault" });
		await go("--yes");
		expect(runSyncTemplates.mock.calls.at(-1)?.[0].context.cliToken).toBe("t");
	});

	it("passes each --template as the templates to publish", async () => {
		await go("--template", "base", "--template", "cli");
		expect(runSyncTemplates.mock.calls.at(-1)?.[0].only).toEqual(["base", "cli"]);
	});

	it("leaves --yes out when it is not given", async () => {
		await go();
		expect(runSyncTemplates.mock.calls.at(-1)?.[0]).not.toHaveProperty("yes");
	});

	it("does nothing when there is no token context", async () => {
		tokenContext.mockReturnValue(undefined);
		await go();
		expect(runSyncTemplates).not.toHaveBeenCalled();
	});

	it("exits 1 when the run fails", async () => {
		runSyncTemplates.mockResolvedValue({ status: "fail", templates: [] });
		await go();
		expect(process.exitCode).toBe(1);
	});
});
