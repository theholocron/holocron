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
vi.mock("../native-app/index.js", () => ({
	runNativeCommand,
	askYesNo: "ask",
	pickDevice: "pick",
}));

import { runCommand } from "../run-command.testing.js";
import { installCommand } from "./install.command.js";

const go = (args: string[]) => runCommand(installCommand, args);

beforeEach(() => {
	vi.clearAllMocks();
	loadConfig.mockResolvedValue({ resolved: { org: "acme" }, filepath: "/x" });
	tokenContext.mockReturnValue({ cliToken: "t" });
	runNativeCommand.mockResolvedValue({ status: "ok" });
});
afterEach(() => void (process.exitCode = undefined));

describe("install command", () => {
	it("opens the menu of the group when no app is named", async () => {
		await go(["install"]);
		expect(launchGroupMenu).toHaveBeenCalledWith("install", expect.anything());
		expect(runNativeCommand).not.toHaveBeenCalled();
	});

	it("installs the named app with the flags it was given", async () => {
		await go(["install", "ios", "--device", "iphone", "--register", "--yes"]);
		const input = runNativeCommand.mock.calls[0]![0];
		expect(input).toMatchObject({
			verb: "install",
			app: "ios",
			device: "iphone",
			register: true,
			yes: true,
			cwd: "/repo",
		});
		expect(input.context).toMatchObject({ repoRoot: "/repo", org: "acme", cliToken: "t" });
	});

	it("registers nothing and asks for nothing by default", async () => {
		await go(["install", "ios"]);
		const input = runNativeCommand.mock.calls[0]![0];
		expect(input).toMatchObject({ register: false, yes: false });
		expect(input.device).toBeUndefined();
	});

	it("does nothing when the tokens cannot be parsed", async () => {
		tokenContext.mockReturnValue(undefined);
		await go(["install", "ios"]);
		expect(runNativeCommand).not.toHaveBeenCalled();
	});

	it("exits 1 on a failure and not on a skip", async () => {
		runNativeCommand.mockResolvedValue({ status: "skip" });
		await go(["install", "ios"]);
		expect(process.exitCode).toBeUndefined();
		runNativeCommand.mockResolvedValue({ status: "fail" });
		await go(["install", "ios"]);
		expect(process.exitCode).toBe(1);
	});
});

describe("install command on a terminal", () => {
	const setTerminal = (value: boolean) => {
		Object.defineProperty(process.stdin, "isTTY", { value, configurable: true });
		Object.defineProperty(process.stdout, "isTTY", { value, configurable: true });
	};
	afterEach(() => setTerminal(false));

	it("hands the questions over, so a person can say yes and pick a device", async () => {
		setTerminal(true);
		await go(["install", "ios"]);
		expect(runNativeCommand.mock.calls[0]![0]).toMatchObject({ terminal: true, ask: "ask", pick: "pick" });
	});

	it("hands none over without a terminal", async () => {
		setTerminal(false);
		await go(["install", "ios"]);
		const input = runNativeCommand.mock.calls[0]![0];
		expect(input.terminal).toBe(false);
		expect(input.ask).toBeUndefined();
		expect(input.pick).toBeUndefined();
	});
});

describe("install command's config loader", () => {
	it("hands the config it already loaded to the run, so nothing is read twice", async () => {
		await go(["install", "ios"]);
		await expect(runNativeCommand.mock.calls[0]![0].load()).resolves.toEqual({
			resolved: { org: "acme" },
			filepath: "/x",
		});
	});
});
