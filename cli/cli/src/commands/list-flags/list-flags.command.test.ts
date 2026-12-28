import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const loadConfig = vi.hoisted(() => vi.fn());
const runListFlags = vi.hoisted(() => vi.fn());
const tokenContext = vi.hoisted(() => vi.fn());
vi.mock("../../config/index.js", () => ({ loadConfig }));
vi.mock("./run-list-flags/index.js", () => ({ runListFlags }));
vi.mock("../token-context/index.js", () => ({ tokenContext }));
vi.mock("../apply-resolved-config/index.js", () => ({ applyResolvedConfig: vi.fn() }));
vi.mock("../resolve-org/index.js", () => ({ resolveOrg: (_a: unknown, c: { org?: string }) => c.org }));

import { listFlagsCommand } from "./list-flags.command.js";

const run = (argv: Record<string, unknown> = {}) =>
	(listFlagsCommand.handler as (a: never) => Promise<void>)({ cwd: "/repo", ...argv } as never);

beforeEach(() => {
	vi.clearAllMocks();
	loadConfig.mockResolvedValue({ resolved: { org: "acme" }, filepath: "/x" });
	tokenContext.mockReturnValue({});
	runListFlags.mockResolvedValue({ status: "ok" });
});
afterEach(() => void (process.exitCode = undefined));

describe("list flags command", () => {
	it("lists every app when none is named, and one app when it is", async () => {
		await run();
		expect(runListFlags.mock.calls[0]![0]).not.toHaveProperty("app");
		await run({ app: "web" });
		expect(runListFlags.mock.calls[1]![0]).toMatchObject({ app: "web", context: { org: "acme" } });
	});

	it("does nothing when the tokens cannot be parsed", async () => {
		tokenContext.mockReturnValue(undefined);
		await run();
		expect(runListFlags).not.toHaveBeenCalled();
	});

	it("exits 1 on a failure, but not otherwise", async () => {
		await run();
		expect(process.exitCode).toBeUndefined();
		runListFlags.mockResolvedValue({ status: "fail" });
		await run();
		expect(process.exitCode).toBe(1);
	});
});
