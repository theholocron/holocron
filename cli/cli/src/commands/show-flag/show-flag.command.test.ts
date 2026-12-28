import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const loadConfig = vi.hoisted(() => vi.fn());
const runShowFlag = vi.hoisted(() => vi.fn());
const tokenContext = vi.hoisted(() => vi.fn());
vi.mock("../../config/index.js", () => ({ loadConfig }));
vi.mock("./run-show-flag/index.js", () => ({ runShowFlag }));
vi.mock("../token-context/index.js", () => ({ tokenContext }));
vi.mock("../apply-resolved-config/index.js", () => ({ applyResolvedConfig: vi.fn() }));
vi.mock("../resolve-org/index.js", () => ({ resolveOrg: (_a: unknown, c: { org?: string }) => c.org }));

import { showFlagCommand } from "./show-flag.command.js";

const run = () =>
	(showFlagCommand.handler as (a: never) => Promise<void>)({
		cwd: "/repo",
		app: "web",
		key: "new-checkout",
	} as never);

beforeEach(() => {
	vi.clearAllMocks();
	loadConfig.mockResolvedValue({ resolved: { org: "acme" }, filepath: "/x" });
	tokenContext.mockReturnValue({});
	runShowFlag.mockResolvedValue({ status: "ok" });
});
afterEach(() => void (process.exitCode = undefined));

describe("show flag command", () => {
	it("shows the named flag of the named app", async () => {
		await run();
		expect(runShowFlag.mock.calls[0]![0]).toMatchObject({
			app: "web",
			key: "new-checkout",
			context: { org: "acme" },
		});
	});

	it("does nothing when the tokens cannot be parsed", async () => {
		tokenContext.mockReturnValue(undefined);
		await run();
		expect(runShowFlag).not.toHaveBeenCalled();
	});

	it("exits 1 on a failure, but not otherwise", async () => {
		await run();
		expect(process.exitCode).toBeUndefined();
		runShowFlag.mockResolvedValue({ status: "fail" });
		await run();
		expect(process.exitCode).toBe(1);
	});
});
