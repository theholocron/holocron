import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const loadConfig = vi.hoisted(() => vi.fn());
const runUpdateFlag = vi.hoisted(() => vi.fn());
const tokenContext = vi.hoisted(() => vi.fn());
const confirm = vi.hoisted(() => vi.fn());
vi.mock("@inquirer/prompts", () => ({ confirm }));
vi.mock("../../config/index.js", () => ({ loadConfig }));
vi.mock("./run-update-flag/index.js", () => ({ runUpdateFlag }));
vi.mock("../token-context/index.js", () => ({ tokenContext }));
vi.mock("../apply-resolved-config/index.js", () => ({ applyResolvedConfig: vi.fn() }));
vi.mock("../resolve-org/index.js", () => ({ resolveOrg: (_a: unknown, c: { org?: string }) => c.org }));

import { updateFlagCommand } from "./update-flag.command.js";

const argv = { cwd: "/repo", dryRun: false, app: "web", key: "new-checkout", env: "preview", value: "true" };
const run = (over: Record<string, unknown> = {}) =>
	(updateFlagCommand.handler as (a: never) => Promise<void>)({ ...argv, ...over } as never);
const isTTY = process.stdin.isTTY;
const setTerminal = (value: boolean) => Object.defineProperty(process.stdin, "isTTY", { value, configurable: true });

beforeEach(() => {
	vi.clearAllMocks();
	loadConfig.mockResolvedValue({ resolved: { org: "acme" }, filepath: "/x" });
	tokenContext.mockReturnValue({});
	runUpdateFlag.mockResolvedValue({ status: "ok" });
	setTerminal(false);
});
afterEach(() => {
	process.exitCode = undefined;
	setTerminal(isTTY === true);
});

describe("update flag command", () => {
	it("passes the app, key, environment and value, and --yes only when given", async () => {
		await run({ yes: true });
		expect(runUpdateFlag.mock.calls[0]![0]).toMatchObject({
			app: "web",
			key: "new-checkout",
			environment: "preview",
			value: "true",
			yes: true,
			context: { dryRun: false, org: "acme" },
		});
		await run();
		expect(runUpdateFlag.mock.calls[1]![0]).not.toHaveProperty("yes");
	});

	it("offers no question without a terminal, and asks through the prompt with one", async () => {
		await run();
		expect(runUpdateFlag.mock.calls[0]![0]).not.toHaveProperty("confirm");
		setTerminal(true);
		confirm.mockResolvedValue(true);
		await run();
		const input = runUpdateFlag.mock.calls[1]![0] as { confirm: (m: string) => Promise<boolean> };
		expect(await input.confirm("Change it?")).toBe(true);
		expect(confirm).toHaveBeenCalledWith({ message: "Change it?", default: false });
	});

	it("does nothing when the tokens cannot be parsed", async () => {
		tokenContext.mockReturnValue(undefined);
		await run();
		expect(runUpdateFlag).not.toHaveBeenCalled();
	});

	it("exits 1 on a failure, but not otherwise", async () => {
		await run();
		expect(process.exitCode).toBeUndefined();
		runUpdateFlag.mockResolvedValue({ status: "fail" });
		await run();
		expect(process.exitCode).toBe(1);
	});
});
