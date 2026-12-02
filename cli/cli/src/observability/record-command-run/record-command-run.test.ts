import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CommandLogMode } from "../../config/index.js";
import { COMMAND_LOG_POST_TIMEOUT_MS, recordCommandRun } from "./record-command-run.js";
import type { CommandRunDeps, CommandRunInput } from "./record-command-run.type.js";

const agentRun: CommandRunInput = {
	command: "sync specs",
	flags: ["dry-run"],
	exitCode: 0,
	durationMs: 1234,
	repo: "theholocron/holocron",
	actor: { actor: "agent", agent: "claude" },
};
const humanRun: CommandRunInput = { ...agentRun, actor: { actor: "human" } };

function fakes(mode: CommandLogMode, over: Partial<CommandRunDeps> = {}) {
	const info = vi.fn();
	const flush = vi.fn(async () => {});
	const post = vi.fn(async (_line: string) => {});
	const deps: CommandRunDeps = { logger: { info, flush }, disabled: false, mode: async () => mode, post, ...over };
	return { deps, info, post, flush };
}

describe("recordCommandRun", () => {
	beforeEach(() => vi.useFakeTimers());
	afterEach(() => vi.useRealTimers());

	it("logs one command_run event for a human run and posts nothing in agents mode", async () => {
		const { deps, info, post } = fakes("agents");
		await recordCommandRun(humanRun, deps);
		expect(info).toHaveBeenCalledTimes(1);
		expect(info).toHaveBeenCalledWith(
			{
				event: "command_run",
				command: "sync specs",
				flags: ["dry-run"],
				repo: "theholocron/holocron",
				exit_code: 0,
				duration_ms: 1234,
				actor: "human",
				agent: undefined,
			},
			"command run"
		);
		expect(post).not.toHaveBeenCalled();
	});

	it.each<CommandLogMode>(["agents", "all"])("logs and posts one line for an agent run in %s mode", async (mode) => {
		const { deps, info, post } = fakes(mode);
		await recordCommandRun(agentRun, deps);
		expect(info).toHaveBeenCalledTimes(1);
		expect(info.mock.calls[0]?.[0]).toMatchObject({ actor: "agent", agent: "claude" });
		expect(post).toHaveBeenCalledTimes(1);
		expect(post).toHaveBeenCalledWith("🤖 claude ran sync specs --dry-run (exit 0, 1.2s) in theholocron/holocron");
	});

	it("posts a human run in all mode", async () => {
		const { deps, post } = fakes("all");
		await recordCommandRun(humanRun, deps);
		expect(post).toHaveBeenCalledWith(expect.stringMatching(/^🧑 human ran sync specs/));
	});

	it("logs but posts nothing in off mode, for an agent too", async () => {
		const { deps, info, post } = fakes("off");
		await recordCommandRun(agentRun, deps);
		expect(info).toHaveBeenCalledTimes(1);
		expect(post).not.toHaveBeenCalled();
	});

	it("records nothing when disabled (CI or test)", async () => {
		const { deps, info, post } = fakes("all", { disabled: true });
		await recordCommandRun(agentRun, deps);
		expect(info).not.toHaveBeenCalled();
		expect(post).not.toHaveBeenCalled();
	});

	it("records nothing for a command on the skip list", async () => {
		const { deps, info, post } = fakes("all");
		await recordCommandRun({ ...agentRun, command: "dev serve" }, deps);
		expect(info).not.toHaveBeenCalled();
		expect(post).not.toHaveBeenCalled();
	});

	it("never carries a flag value or a positional into the event or the line", async () => {
		const canary = "ghp_CANARYsecret123";
		const { deps, info, post } = fakes("all");
		await recordCommandRun({ ...agentRun, command: "new secret", flags: ["token"] }, deps);
		expect(JSON.stringify(info.mock.calls)).not.toContain(canary);
		expect(JSON.stringify(post.mock.calls)).not.toContain(canary);
	});

	it("stops waiting for a post after two seconds and does not throw", async () => {
		const post = vi.fn(() => new Promise<void>(() => {}));
		const { deps } = fakes("agents", { post });
		let done = false;
		const run = recordCommandRun(agentRun, deps).then(() => {
			done = true;
		});
		await vi.advanceTimersByTimeAsync(COMMAND_LOG_POST_TIMEOUT_MS - 1);
		expect(done).toBe(false);
		await vi.advanceTimersByTimeAsync(1);
		await run;
		expect(done).toBe(true);
		expect(post).toHaveBeenCalledTimes(1);
	});

	it("flushes the logger, also for a run that posts nothing", async () => {
		const { deps, flush } = fakes("agents");
		await recordCommandRun(humanRun, deps);
		expect(flush).toHaveBeenCalledTimes(1);
	});

	it("stops waiting for a setting that never arrives, and for a flush that never ends", async () => {
		const hangingMode = fakes("agents", { mode: () => new Promise<never>(() => {}) });
		const run = recordCommandRun(agentRun, hangingMode.deps);
		await vi.advanceTimersByTimeAsync(COMMAND_LOG_POST_TIMEOUT_MS);
		await expect(run).resolves.toBeUndefined();
		expect(hangingMode.post).not.toHaveBeenCalled();
		const hangingFlush = fakes("agents", { logger: { info: vi.fn(), flush: () => new Promise<never>(() => {}) } });
		const second = recordCommandRun(agentRun, hangingFlush.deps);
		await vi.advanceTimersByTimeAsync(COMMAND_LOG_POST_TIMEOUT_MS);
		await expect(second).resolves.toBeUndefined();
	});

	it("goes on when the flush fails", async () => {
		const { deps, post } = fakes("agents", {
			logger: { info: vi.fn(), flush: () => Promise.reject(new Error("x")) },
		});
		await recordCommandRun(agentRun, deps);
		expect(post).toHaveBeenCalledTimes(1);
	});

	it("swallows a provider that throws, a rejected post and a failing setting", async () => {
		const throwing = fakes("agents", {
			post: () => {
				throw new Error("no webhook");
			},
		});
		await expect(recordCommandRun(agentRun, throwing.deps)).resolves.toBeUndefined();
		const rejecting = fakes("agents", {
			post: () => Promise.reject(new Error("HOLOCRON_NOTIFY_WEBHOOK_AGENT_LOG")),
		});
		await expect(recordCommandRun(agentRun, rejecting.deps)).resolves.toBeUndefined();
		const noConfig = fakes("agents", {
			mode: () => Promise.reject(new Error("no holocron.config")),
		});
		await expect(recordCommandRun(agentRun, noConfig.deps)).resolves.toBeUndefined();
		expect(noConfig.post).not.toHaveBeenCalled();
	});

	it("leaves the exit code alone", async () => {
		const before = process.exitCode;
		const { deps } = fakes("agents", { post: () => Promise.reject(new Error("down")) });
		await recordCommandRun({ ...agentRun, exitCode: 3 }, deps);
		expect(process.exitCode).toBe(before);
	});

	it("does not record itself again while a record is being made", async () => {
		const inner = fakes("agents");
		const post = vi.fn(async () => {
			await recordCommandRun(agentRun, inner.deps);
		});
		const { deps } = fakes("agents", { post });
		await recordCommandRun(agentRun, deps);
		expect(post).toHaveBeenCalledTimes(1);
		expect(inner.info).not.toHaveBeenCalled();
		// ...and the guard is released afterwards.
		await recordCommandRun(agentRun, inner.deps);
		expect(inner.info).toHaveBeenCalledTimes(1);
	});

	describe("with a command thread (step 7)", () => {
		it("ends the thread with the line and posts nothing to the channel", async () => {
			const finish = vi.fn(async (_line: string) => true);
			const { deps, post } = fakes("all", { thread: { finish } });
			await recordCommandRun(agentRun, deps);
			expect(finish).toHaveBeenCalledWith(expect.stringContaining("ran sync specs --dry-run (exit 0"));
			expect(post).not.toHaveBeenCalled();
		});

		it("posts the line to the channel as before when the thread did not take it", async () => {
			const finish = vi.fn(async (_line: string) => false);
			const { deps, post } = fakes("agents", { thread: { finish } });
			await recordCommandRun(agentRun, deps);
			expect(post).toHaveBeenCalledTimes(1);
		});

		it("still leaves a human run alone in agents mode when the thread is not open", async () => {
			const { deps, post } = fakes("agents", { thread: { finish: async () => false } });
			await recordCommandRun(humanRun, deps);
			expect(post).not.toHaveBeenCalled();
		});
	});
});
