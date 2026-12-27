import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const loadConfig = vi.hoisted(() => vi.fn());
const tokenContext = vi.hoisted(() => vi.fn());
const runNativeCommand = vi.hoisted(() => vi.fn());
const launchGroupMenu = vi.hoisted(() => vi.fn());
vi.mock("../../config/index.js", () => ({ loadConfig }));
vi.mock("../token-context/index.js", () => ({ tokenContext }));
vi.mock("../apply-resolved-config/index.js", () => ({ applyResolvedConfig: vi.fn() }));
vi.mock("../resolve-org/index.js", () => ({ resolveOrg: (_a: unknown, c: { org?: string }) => c.org }));
vi.mock("../group-menu/index.js", () => ({ launchGroupMenu }));
vi.mock("../native-app/index.js", () => ({ runNativeCommand, askYesNo: "ask" }));

import { runCommand } from "../run-command.testing.js";
import { openCommand } from "./open.command.js";

const go = (args: string[]) => runCommand(openCommand, args);

beforeEach(() => {
	vi.clearAllMocks();
	loadConfig.mockResolvedValue({ resolved: { org: "acme" }, filepath: "/x" });
	tokenContext.mockReturnValue({});
	runNativeCommand.mockResolvedValue({ status: "ok" });
});
afterEach(() => void (process.exitCode = undefined));

describe("open command", () => {
	it("opens the menu of the group when no app is named", async () => {
		await go(["open"]);
		expect(launchGroupMenu).toHaveBeenCalledWith("open", expect.anything());
		expect(runNativeCommand).not.toHaveBeenCalled();
	});

	it("opens the named app", async () => {
		await go(["open", "ios", "--yes"]);
		expect(runNativeCommand.mock.calls[0]![0]).toMatchObject({
			verb: "open",
			app: "ios",
			yes: true,
			register: false,
		});
	});

	it("does nothing when the tokens cannot be parsed, and exits 1 on a failure", async () => {
		tokenContext.mockReturnValue(undefined);
		await go(["open", "ios"]);
		expect(runNativeCommand).not.toHaveBeenCalled();
		tokenContext.mockReturnValue({});
		runNativeCommand.mockResolvedValue({ status: "fail" });
		await go(["open", "ios"]);
		expect(process.exitCode).toBe(1);
	});
});

describe("open command on a terminal", () => {
	const setTerminal = (value: boolean) => {
		Object.defineProperty(process.stdin, "isTTY", { value, configurable: true });
		Object.defineProperty(process.stdout, "isTTY", { value, configurable: true });
	};
	afterEach(() => setTerminal(false));

	it("hands the question over only on a terminal", async () => {
		setTerminal(true);
		await go(["open", "ios"]);
		expect(runNativeCommand.mock.calls[0]![0]).toMatchObject({ terminal: true, ask: "ask" });
		setTerminal(false);
		await go(["open", "ios"]);
		expect(runNativeCommand.mock.calls[1]![0].ask).toBeUndefined();
	});
});

describe("open command's config loader", () => {
	it("hands the config it already loaded to the run, so nothing is read twice", async () => {
		await go(["open", "ios"]);
		await expect(runNativeCommand.mock.calls[0]![0].load()).resolves.toEqual({
			resolved: { org: "acme" },
			filepath: "/x",
		});
	});
});
