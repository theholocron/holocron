import { describe, expect, it, vi } from "vitest";

import type { CommandLogMode } from "../../config/index.js";
import { recordCliRun } from "./record-cli-run.js";
import type { CliRunDeps } from "./record-cli-run.type.js";

const CANARY = "ghp_CANARYsecret123";

function fakes(over: { disabled?: boolean; mode?: CommandLogMode } = {}) {
	const info = vi.fn();
	const flush = vi.fn(async () => {});
	const post = vi.fn(async (_line: string) => {});
	const deps: CliRunDeps = {
		record: {
			logger: { info, flush },
			disabled: over.disabled ?? false,
			mode: async () => over.mode ?? "agents",
			post,
		},
		actor: { actor: "agent", agent: "claude" },
		now: () => 5_000,
		repo: async () => "theholocron/holocron",
	};
	return { deps, info, post, flush };
}

const input = {
	words: ["sync", "specs"],
	args: ["sync", "specs", "--dry-run", "--token", CANARY],
	cwd: "/repo",
	startedAt: 3_800,
	exitCode: 0,
};

describe("recordCliRun", () => {
	it("records a successful run: command, flag names, duration, repo and actor", async () => {
		const { deps, info, post } = fakes();
		await recordCliRun(input, deps);
		expect(info.mock.calls[0]?.[0]).toEqual({
			event: "command_run",
			command: "sync specs",
			flags: ["dry-run", "token"],
			repo: "theholocron/holocron",
			exit_code: 0,
			duration_ms: 1200,
			actor: "agent",
			agent: "claude",
		});
		expect(post).toHaveBeenCalledWith(
			"🤖 claude ran sync specs --dry-run --token (exit 0, 1.2s) in theholocron/holocron"
		);
		expect(JSON.stringify([info.mock.calls, post.mock.calls])).not.toContain(CANARY);
	});

	it("records a failed run with its exit code", async () => {
		const { deps, post } = fakes();
		await recordCliRun({ ...input, exitCode: 1 }, deps);
		expect(post).toHaveBeenCalledWith(expect.stringContaining("(exit 1, 1.2s)"));
	});

	it("does nothing when disabled or for a skipped command", async () => {
		const off = fakes({ disabled: true });
		await recordCliRun(input, off.deps);
		expect(off.info).not.toHaveBeenCalled();
		const dev = fakes();
		await recordCliRun({ ...input, words: ["dev", "serve"] }, dev.deps);
		expect(dev.info).not.toHaveBeenCalled();
		const help = fakes();
		await recordCliRun({ ...input, args: ["sync", "--help"] }, help.deps);
		expect(help.info).not.toHaveBeenCalled();
		const unknown = fakes();
		await recordCliRun({ ...input, words: [CANARY] }, unknown.deps);
		expect(unknown.info).not.toHaveBeenCalled();
	});

	it("never throws, even when the repository lookup does", async () => {
		const { deps } = fakes();
		deps.repo = () => Promise.reject(new Error("boom"));
		await expect(recordCliRun(input, deps)).resolves.toBeUndefined();
	});
});
