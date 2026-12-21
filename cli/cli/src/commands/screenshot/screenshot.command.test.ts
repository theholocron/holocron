import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import yargs, { type Argv } from "yargs";

const loadConfig = vi.hoisted(() => vi.fn());
const runScreenshot = vi.hoisted(() => vi.fn());
const tokenContext = vi.hoisted(() => vi.fn());
vi.mock("../../config/index.js", () => ({ loadConfig }));
vi.mock("./screenshot.js", () => ({ runScreenshot }));
vi.mock("../token-context/index.js", () => ({ tokenContext }));
vi.mock("../apply-resolved-config/index.js", () => ({ applyResolvedConfig: vi.fn() }));
vi.mock("../resolve-org/index.js", () => ({ resolveOrg: (_a: unknown, c: { org?: string }) => c.org }));
vi.mock("../../plugin/index.js", () => ({ PluginLoader: class {} }));

import { screenshotCommand } from "./screenshot.command.js";

const run = (argv: Record<string, unknown> = {}) =>
	(screenshotCommand.handler as (a: never) => Promise<void>)({ cwd: "/repo", dryRun: false, ...argv } as never);

beforeEach(() => {
	vi.clearAllMocks();
	loadConfig.mockResolvedValue({ resolved: { org: "acme" }, filepath: "/x" });
	tokenContext.mockReturnValue({});
	runScreenshot.mockResolvedValue({ status: "ok", pages: [] });
});
afterEach(() => {
	process.exitCode = undefined;
});

describe("screenshot command", () => {
	it("hands the flags to the run and leaves the exit code alone on success", async () => {
		await run({ app: "web", baseUrl: "http://localhost:4000", check: true, body: false, showBefore: true });
		const input = runScreenshot.mock.calls[0]?.[0];
		expect(input).toMatchObject({
			app: "web",
			baseUrl: "http://localhost:4000",
			check: true,
			showBefore: true,
			context: { repoRoot: "/repo", dryRun: false, org: "acme" },
		});
		expect(input).not.toHaveProperty("body");
		expect(process.exitCode).toBeUndefined();
	});

	it("prints the run's lines to the terminal", async () => {
		const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
		runScreenshot.mockImplementation(async (input: { print: (line: string) => void }) => {
			input.print("a line");
			return { status: "ok", pages: [] };
		});
		await run();
		expect(log).toHaveBeenCalledWith("a line");
		log.mockRestore();
	});

	it("passes --body and leaves unset flags out", async () => {
		await run({ body: true });
		const input = runScreenshot.mock.calls[0]?.[0];
		expect(input.body).toBe(true);
		for (const key of ["app", "baseUrl", "check", "showBefore"]) expect(input).not.toHaveProperty(key);
	});

	it("exits 1 when the run fails, and does nothing without tokens", async () => {
		runScreenshot.mockResolvedValue({ status: "fail", pages: [] });
		await run();
		expect(process.exitCode).toBe(1);
		process.exitCode = undefined;
		tokenContext.mockReturnValue(undefined);
		runScreenshot.mockClear();
		await run();
		expect(runScreenshot).not.toHaveBeenCalled();
	});

	it("parses with real yargs: no flag at all is fine, each flag alone is fine, --check with --body is refused", () => {
		// The builder is run against real yargs, not a fake: yargs counts a default as "set", so a `default: false` on
		// `check` and `body` made `conflicts()` fail every run, even `holocron screenshot` with no flag.
		const parse = (...args: string[]) =>
			(screenshotCommand.builder as unknown as (y: Argv) => Argv)(
				yargs(args)
					.exitProcess(false)
					.fail((message, error) => {
						throw error ?? new Error(message);
					})
			).parseSync();
		expect(() => parse()).not.toThrow();
		expect(parse("--check")).toMatchObject({ check: true });
		expect(parse("--body", "--show-before")).toMatchObject({ body: true, showBefore: true });
		expect(() => parse("--check", "--body")).toThrow(/mutually exclusive/);
	});

	it("declares its flags", () => {
		const options: Record<string, unknown> = {};
		const y = {
			option: (name: string) => {
				options[name] = true;
				return y;
			},
			conflicts: () => y,
		};
		(screenshotCommand.builder as (y: unknown) => unknown)(y);
		expect(Object.keys(options)).toEqual(["app", "base-url", "check", "body", "show-before"]);
	});
});
