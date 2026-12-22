import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const loadConfig = vi.hoisted(() => vi.fn());
const tokenContext = vi.hoisted(() => vi.fn());
const runCleanupPreview = vi.hoisted(() => vi.fn());
vi.mock("../../config/index.js", () => ({ loadConfig }));
vi.mock("./index.js", () => ({ runCleanupPreview }));
vi.mock("@theholocron/kyber/prompts", async (importActual) => ({
	...(await importActual<typeof import("@theholocron/kyber/prompts")>()),
	promptForPositionals: async (_e: unknown, argv: Record<string, unknown>) => [argv["pr"]],
}));
vi.mock("../token-context/index.js", () => ({ tokenContext }));
vi.mock("../apply-resolved-config/index.js", () => ({ applyResolvedConfig: vi.fn() }));
vi.mock("../resolve-org/index.js", () => ({ resolveOrg: () => "acme" }));

import { runCommand } from "../run-command.testing.js";
import { cleanupPreviewCommand } from "./cleanup-preview.command.js";

const go = (args: string[]) => runCommand(cleanupPreviewCommand, args);

beforeEach(() => {
	vi.clearAllMocks();
	loadConfig.mockResolvedValue({ resolved: { org: "acme" }, filepath: "/x" });
	tokenContext.mockReturnValue({ cliToken: "t" });
	runCleanupPreview.mockResolvedValue({ status: "ok" });
});
afterEach(() => {
	process.exitCode = undefined;
	vi.unstubAllEnvs();
});

describe("cleanup-preview command", () => {
	it("passes the app and the head branch from the environment when given", async () => {
		vi.stubEnv("HOLOCRON_PREVIEW_BRANCH", "feat/x");
		await go(["cleanup-preview", "7", "--project", "p", "--app", "api"]);
		expect(runCleanupPreview.mock.calls[0]![0]).toMatchObject({
			prNumber: 7,
			project: "p",
			app: "api",
			headBranch: "feat/x",
		});
	});

	it("passes the variable named by --api-env, and leaves it out when none is named (#3420)", async () => {
		await go(["cleanup-preview", "7", "--project", "p", "--api-env", "NEXT_PUBLIC_RANDO_API_URL"]);
		await go(["cleanup-preview", "7", "--project", "p"]);
		expect(runCleanupPreview.mock.calls[0]![0].apiEnv).toBe("NEXT_PUBLIC_RANDO_API_URL");
		expect("apiEnv" in runCleanupPreview.mock.calls[1]![0]).toBe(false);
	});

	it("leaves both out when not given, and exits 1 on a failure", async () => {
		vi.stubEnv("HOLOCRON_PREVIEW_BRANCH", "");
		runCleanupPreview.mockResolvedValue({ status: "fail" });
		await go(["cleanup-preview", "7", "--project", "p"]);
		const input = runCleanupPreview.mock.calls[0]![0];
		expect("app" in input).toBe(false);
		expect("headBranch" in input).toBe(false);
		expect(process.exitCode).toBe(1);
	});
});
