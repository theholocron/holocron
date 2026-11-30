import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const startAgent = vi.hoisted(() => vi.fn());
vi.mock("./start-agent.js", () => ({ startAgent }));

import { runCommand } from "../run-command.testing.js";
import { startAgentCommand } from "./start-agent.command.js";
import { startAgentEntry } from "./start-agent.entry.js";

beforeEach(() => {
	vi.clearAllMocks();
	startAgent.mockResolvedValue(undefined);
});
afterEach(() => {
	process.exitCode = undefined;
});

describe("start agent", () => {
	it("hands everything after -- to the launcher, untouched, flags and all", async () => {
		await runCommand(startAgentCommand, ["agent", "--", "claude", "--model", "x"]);
		const argv = startAgent.mock.calls[0]![0] as Record<string, unknown>;
		expect(argv["--"]).toEqual(["claude", "--model", "x"]);
	});

	it("has no command to run when nothing follows", async () => {
		await runCommand(startAgentCommand, ["agent"]);
		expect((startAgent.mock.calls[0]![0] as Record<string, unknown>)["--"]).toBeUndefined();
	});

	it("is a menu entry that asks for nothing and supports a dry run", () => {
		expect(startAgentEntry).toMatchObject({
			name: "start agent",
			positionals: [],
			options: [],
			supportsDryRun: true,
		});
	});
});
