import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const lintCommitMsgFile = vi.hoisted(() => vi.fn());
const loadTasksConfig = vi.hoisted(() => vi.fn());
const ci = vi.hoisted(() => vi.fn());
const run = vi.hoisted(() => vi.fn());
const createAstromech = vi.hoisted(() => vi.fn(() => ({ ci, run })));
const buildCliLogger = vi.hoisted(() => vi.fn(() => ({ logger: "logger" })));
const reportError = vi.hoisted(() => vi.fn());
vi.mock("@theholocron/astromech", () => ({ createAstromech, describeTasks: () => "the tasks" }));
vi.mock("@theholocron/astromech/config", () => ({ loadTasksConfig }));
vi.mock("@theholocron/astromech/lint", () => ({ lintCommitMsgFile }));
vi.mock("../../observability/logger/index.js", () => ({ buildCliLogger, reportError }));
const runNativeApp = vi.hoisted(() => vi.fn());
const tokenContext = vi.hoisted(() => vi.fn());
vi.mock("../native-app/index.js", () => ({ runNativeApp }));
vi.mock("../token-context/index.js", () => ({ tokenContext }));

import { runCommand } from "../run-command.testing.js";
import { runCommand as runCmd } from "./run.command.js";

const go = (args: string[]) => runCommand(runCmd, args);

beforeEach(() => {
	vi.clearAllMocks();
	loadTasksConfig.mockResolvedValue({ tasks: "config" });
	ci.mockReturnValue({ status: "ok" });
	run.mockReturnValue({ status: "ok" });
	lintCommitMsgFile.mockResolvedValue({ valid: true, violations: [] });
	runNativeApp.mockResolvedValue({ handled: false });
	tokenContext.mockReturnValue({});
});
afterEach(() => void (process.exitCode = undefined));

describe("run command", () => {
	it("runs a task with the job, the args after `--`, and the flags", async () => {
		await go(["run", "audit", "performance", "extra", "--required", "--filter", "web", "--", "--config=x"]);
		expect(buildCliLogger).toHaveBeenCalledWith(expect.anything(), { command: "run" });
		expect(createAstromech).toHaveBeenCalledWith({ cwd: "/repo", logger: "logger", config: { tasks: "config" } });
		expect(run).toHaveBeenCalledWith("audit", {
			job: "performance",
			args: ["extra"],
			passthrough: ["--config=x"],
			dryRun: false,
			required: true,
			filter: "web",
		});
		expect(process.exitCode).toBeUndefined();
	});

	it("leaves out a job and a filter it was not given, and exits 1 for a failed or unknown task", async () => {
		run.mockReturnValue({ status: "unknown" });
		await go(["run", "test"]);
		const options = run.mock.calls[0]![1];
		expect("job" in options || "filter" in options).toBe(false);
		expect(process.exitCode).toBe(1);
		process.exitCode = undefined;
		run.mockReturnValue({ status: "fail" });
		await go(["run", "test"]);
		expect(process.exitCode).toBe(1);
	});

	it("passes --affected and --base to the task and to ci", async () => {
		await go(["run", "test", "--affected", "--base", "abc"]);
		expect(run).toHaveBeenCalledWith("test", expect.objectContaining({ affected: true, base: "abc" }));
		await go(["run", "ci", "--affected", "--base", "abc"]);
		expect(ci).toHaveBeenCalledWith(expect.objectContaining({ affected: true, base: "abc" }));
	});

	it("treats `lint` with any other job as a plain task", async () => {
		await go(["run", "lint", "eslint"]);
		expect(buildCliLogger).toHaveBeenCalledWith(expect.anything(), { command: "run" });
		expect(run).toHaveBeenCalledWith("lint", expect.objectContaining({ job: "eslint" }));
		expect(lintCommitMsgFile).not.toHaveBeenCalled();
	});

	it("copes with a caller that gives no passthrough list at all", async () => {
		await (runCmd.handler as (a: never) => Promise<void>)({
			task: "build",
			cwd: "/repo",
			dryRun: false,
			required: false,
		} as never);
		expect(run).toHaveBeenCalledWith("build", expect.objectContaining({ passthrough: [] }));
	});

	it("runs without a task manifest when the config cannot be read", async () => {
		loadTasksConfig.mockRejectedValue(new Error("no config"));
		await go(["run", "build"]);
		expect(createAstromech).toHaveBeenCalledWith(expect.objectContaining({ config: undefined }));
	});

	it("runs `ci` as the merge-gating suite: the required checks, or all of them with --all", async () => {
		await go(["run", "ci"]);
		expect(buildCliLogger).toHaveBeenCalledWith(expect.anything(), { command: "run ci" });
		expect(ci).toHaveBeenCalledWith({ dryRun: false, scope: "required" });
		await go(["run", "ci", "--all", "--filter", "web", "--dry-run"]);
		expect(ci).toHaveBeenLastCalledWith({ dryRun: true, scope: "all", filter: "web" });
		expect(run).not.toHaveBeenCalled();
	});

	it("exits 1 when `ci` failed, and runs it without a manifest when the config cannot be read", async () => {
		loadTasksConfig.mockRejectedValue(new Error("no config"));
		ci.mockReturnValue({ status: "fail" });
		await go(["run", "ci"]);
		expect(createAstromech).toHaveBeenCalledWith(expect.objectContaining({ config: undefined }));
		expect(process.exitCode).toBe(1);
	});

	it("lints the commit message file git passes, and prints each violation", async () => {
		await go(["run", "lint", "commit-msg", "--", ".git/COMMIT_EDITMSG"]);
		expect(buildCliLogger).toHaveBeenCalledWith(expect.anything(), { command: "run lint commit-msg" });
		expect(lintCommitMsgFile).toHaveBeenCalledWith(".git/COMMIT_EDITMSG", "/repo");
		expect(process.exitCode).toBeUndefined();
		const error = vi.spyOn(console, "error").mockImplementation(() => {});
		lintCommitMsgFile.mockResolvedValue({
			valid: false,
			violations: [{ rule: "header-max-length", message: "too long" }],
		});
		await go(["run", "lint", "commit-msg", "--", "msg"]);
		expect(error).toHaveBeenCalledWith("✖ header-max-length: too long");
		expect(process.exitCode).toBe(1);
		error.mockRestore();
	});

	it("takes the commit message file as a positional too, the way the commit-msg hook passes it", async () => {
		await go(["run", "lint", "commit-msg", ".git/COMMIT_EDITMSG"]);
		expect(lintCommitMsgFile).toHaveBeenCalledWith(".git/COMMIT_EDITMSG", "/repo");
	});

	it("passes the words after the task as args and --check as the read-only form", async () => {
		await go(["run", "test", "unit", "storybook"]);
		expect(run).toHaveBeenCalledWith(
			"test",
			expect.objectContaining({ job: "unit", args: ["storybook"], passthrough: [] })
		);
		await go(["run", "format", "--check"]);
		expect(run).toHaveBeenLastCalledWith("format", expect.objectContaining({ check: true }));
	});

	it("says the file is missing when `lint commit-msg` is given none", async () => {
		await go(["run", "lint", "commit-msg"]);
		expect(reportError).toHaveBeenCalledWith(expect.stringContaining("missing <file>"));
		expect(lintCommitMsgFile).not.toHaveBeenCalled();
		expect(process.exitCode).toBe(1);
	});
});

describe("run command and an Xcode app", () => {
	it("hands the task and the job to the native app run first, and goes on when the word is no such app", async () => {
		await go(["run", "build", "ios"]);
		expect(runNativeApp).toHaveBeenCalledWith(
			expect.objectContaining({
				task: "build",
				job: "ios",
				cwd: "/repo",
				context: { repoRoot: "/repo", dryRun: false },
			})
		);
		expect(run).toHaveBeenCalledWith("build", expect.objectContaining({ job: "ios" }));
	});

	it("does not run the task through turbo when the word is a native app, and exits 1 only on a failure", async () => {
		runNativeApp.mockResolvedValue({ handled: true, status: "skip" });
		await go(["run", "build", "ios"]);
		expect(run).not.toHaveBeenCalled();
		expect(process.exitCode).toBeUndefined();
		runNativeApp.mockResolvedValue({ handled: true, status: "fail" });
		await go(["run", "build", "ios"]);
		expect(process.exitCode).toBe(1);
	});

	it("asks nothing of the native run for a task with no job, and stops when the tokens cannot be parsed", async () => {
		await go(["run", "build"]);
		expect(runNativeApp).not.toHaveBeenCalled();
		tokenContext.mockReturnValue(undefined);
		await go(["run", "build", "ios"]);
		expect(run).toHaveBeenCalledTimes(1);
	});
});
