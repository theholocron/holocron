import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const loadConfig = vi.hoisted(() => vi.fn());
const tokenContext = vi.hoisted(() => vi.fn());
const runUpdateGitHubApp = vi.hoisted(() => vi.fn());
vi.mock("../../config/index.js", async (importActual) => ({
	...(await importActual<typeof import("../../config/index.js")>()),
	loadConfig,
}));
vi.mock("./run-update-github-app/index.js", () => ({ runUpdateGitHubApp }));
vi.mock("../token-context/index.js", () => ({ tokenContext }));
vi.mock("../apply-resolved-config/index.js", () => ({ applyResolvedConfig: vi.fn() }));
vi.mock("../resolve-org/index.js", () => ({ resolveOrg: (_a: unknown, c: { org?: string }) => c.org }));

import { runCommand } from "../run-command.testing.js";
import { updateCommand } from "../update/update.command.js";
import { updateGitHubAppEntry } from "./update-github-app.entry.js";

const go = (...args: string[]) => runCommand(updateCommand, ["update", "github-app", ...args]);

beforeEach(() => {
	vi.clearAllMocks();
	loadConfig.mockResolvedValue({ resolved: { org: "acme" }, filepath: "/x" });
	tokenContext.mockReturnValue({ cliToken: "t" });
	runUpdateGitHubApp.mockResolvedValue({ status: "ok", rows: [] });
});
afterEach(() => void (process.exitCode = undefined));

describe("update github-app", () => {
	it("passes the action and the layer with the context, and nothing that was not given", async () => {
		await go("--layer", "preview", "--suspend", "--dry-run");
		const input = runUpdateGitHubApp.mock.calls[0]![0];
		expect(input).toMatchObject({
			action: "suspend",
			layer: "preview",
			context: expect.objectContaining({ repoRoot: "/repo", dryRun: true, cliToken: "t", org: "acme" }),
		});
		for (const key of ["app", "yes"]) expect(input).not.toHaveProperty(key);
	});

	it("passes --resume, --app and --yes", async () => {
		await go("--app", "Sentinel - dev", "--resume", "--yes");
		const input = runUpdateGitHubApp.mock.calls[0]![0];
		expect(input).toMatchObject({ action: "resume", app: "Sentinel - dev", yes: true });
		expect(input).not.toHaveProperty("layer");
	});

	it("needs one of --suspend and --resume, and takes not both", async () => {
		await expect(go("--layer", "dev")).rejects.toThrow();
		await expect(go("--layer", "dev", "--suspend", "--resume")).rejects.toThrow();
		expect(runUpdateGitHubApp).not.toHaveBeenCalled();
	});

	it("exits non-zero when the run fails, and does nothing when the token flags are unusable", async () => {
		runUpdateGitHubApp.mockResolvedValueOnce({ status: "fail", rows: [] });
		await go("--layer", "dev", "--suspend");
		expect(process.exitCode).toBe(1);
		process.exitCode = undefined;
		tokenContext.mockReturnValueOnce(undefined);
		runUpdateGitHubApp.mockClear();
		await go("--layer", "dev", "--suspend");
		expect(runUpdateGitHubApp).not.toHaveBeenCalled();
	});

	it("does nothing when the command line was already rejected, since yargs still runs the handler", async () => {
		process.exitCode = 1;
		await go("--layer", "dev", "--suspend", "--yes");
		expect(runUpdateGitHubApp).not.toHaveBeenCalled();
		expect(loadConfig).not.toHaveBeenCalled();
	});

	it("is in the menu as a command that supports a dry run", () => {
		expect(updateGitHubAppEntry).toMatchObject({ name: "update github-app", supportsDryRun: true });
		expect(updateGitHubAppEntry.options?.map((option) => option.key)).toEqual(["layer", "suspend"]);
	});
});
